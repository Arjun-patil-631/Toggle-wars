import {
  BaselineManager,
  EvaluationEngine,
  FlagsmithCliAdapter,
  JsonFileBaselineStorage,
  JsonFileTestRunStorage,
  PersonaManager,
  PolicyEngine,
  PolicyParser,
  RegressionComparator,
  ReplayEngine
} from '@flagtripwire/core';
import chalk from 'chalk';
import ora from 'ora';
import path from 'path';
import { loadConfig } from '../config.js';

export async function testCommand(options: {
  json?: boolean;
  baseline?: boolean;
  saveBaseline?: boolean;
}): Promise<void> {
  const config = loadConfig();
  const spinner = ora();

  if (!options.json) {
    console.log(chalk.bold.hex('#7c3aed')(`\n⚡ FLAGTRIPWIRE TEST RUNNER`));
    console.log(chalk.dim(`Target: ${config.flagsmith.apiUrl} | Env: ser.***\n`));
    spinner.start('Loading personas and policies...');
  }

  let personaManager;
  let policies;
  try {
    personaManager = await PersonaManager.loadFromYamlFile(path.resolve(process.cwd(), config.personasPath));
    policies = await PolicyParser.loadFromFile(path.resolve(process.cwd(), config.policiesPath));
  } catch (err) {
    if (options.json) {
      console.log(JSON.stringify({ error: (err as Error).message }));
    } else {
      spinner.fail(`Setup error: ${(err as Error).message}`);
    }
    process.exit(1);
  }

  const personas = personaManager.getAll();
  if (personas.length === 0) {
    if (options.json) {
      console.log(JSON.stringify({ error: 'No personas defined' }));
    } else {
      spinner.fail('No personas found in ' + config.personasPath);
    }
    process.exit(1);
  }

  // Run Evaluations
  if (!options.json) {
    spinner.text = `Evaluating ${personas.length} personas against Flagsmith...`;
  }

  const adapter = new FlagsmithCliAdapter({
    apiUrl: config.flagsmith.apiUrl,
    environmentKey: config.flagsmith.environmentKey
  });
  const engine = new EvaluationEngine(adapter);

  let matrix;
  let evaluations;
  try {
    evaluations = await engine.evaluatePersonas(personas);
    matrix = EvaluationEngine.constructMatrix(personas, evaluations);
  } catch (err) {
    if (options.json) {
      console.log(JSON.stringify({ error: (err as Error).message }));
    } else {
      spinner.fail(`Flagsmith evaluation failed: ${(err as Error).message}`);
    }
    process.exit(1);
  }

  // Run Policies
  if (!options.json) {
    spinner.text = `Evaluating ${policies.length} policies...`;
  }

  const policyEngine = new PolicyEngine(policies);
  const policyResult = policyEngine.evaluate(evaluations);

  // Record test run for Replay Lab
  const runStorage = new JsonFileTestRunStorage(path.resolve(process.cwd(), config.dataDir));
  const replayEngine = new ReplayEngine(runStorage);
  await replayEngine.saveRun(matrix, { source: 'cli', policyResult });

  // Optional: Baseline comparison
  const storage = new JsonFileBaselineStorage(path.resolve(process.cwd(), config.dataDir));
  const baselineManager = new BaselineManager(storage);

  let regressionResult = null;
  if (options.baseline) {
    const latestBaseline = await baselineManager.getLatestBaseline();
    if (latestBaseline) {
      regressionResult = RegressionComparator.compare(latestBaseline, matrix, policyResult);
    }
  }

  // Optional: Save as baseline
  let savedBaselineId = null;
  if (options.saveBaseline) {
    const saved = await baselineManager.saveFromMatrix(matrix, { policyResult });
    savedBaselineId = saved.id;
  }

  if (options.json) {
    console.log(
      JSON.stringify(
        {
          timestamp: new Date().toISOString(),
          environment: config.flagsmith.apiUrl,
          matrix,
          policies: policyResult,
          regression: regressionResult,
          savedBaselineId,
          success: policyResult.failedCount === 0 && (!regressionResult || !regressionResult.hasRegressions)
        },
        null,
        2
      )
    );
  } else {
    spinner.stop();

    // Print Matrix Summary
    console.log(chalk.bold(`--- FEATURE MATRIX ---`));
    console.log(`Personas: ${chalk.cyan(personas.map((p) => p.identity).join(', '))}`);
    console.log(`Features: ${chalk.cyan(matrix.features.join(', '))}`);

    for (const persona of personas) {
      const row = matrix.cells[persona.identity];
      const activeFlags = Object.entries(row)
        .filter(([, f]) => f.enabled)
        .map(([name]) => name);
      console.log(`  ${chalk.bold(persona.name.padEnd(24))} → ${activeFlags.length > 0 ? chalk.green(activeFlags.join(', ')) : chalk.dim('none')}`);
    }

    // Print Policy Results
    console.log(chalk.bold(`\n--- POLICY CHECKS ---`));
    for (const res of policyResult.results) {
      if (res.status === 'pass') {
        console.log(`  ${chalk.green('✓ PASS')}  [${chalk.dim(res.policy.severity.toUpperCase())}] ${chalk.bold(res.policy.id)}: ${res.policy.name}`);
      } else {
        console.log(`  ${chalk.red('✗ FAIL')}  [${chalk.red.bold(res.policy.severity.toUpperCase())}] ${chalk.bold(res.policy.id)}: ${res.policy.name}`);
        for (const v of res.violations) {
          console.log(`         ${chalk.red('↳')} ${v.explanation}`);
        }
      }
    }

    // Print Regression Results if requested
    if (options.baseline && regressionResult) {
      console.log(chalk.bold(`\n--- REGRESSION WATCH ---`));
      if (!regressionResult.hasRegressions) {
        console.log(chalk.green(`  ✓ No regressions detected against baseline ${regressionResult.baselineId}`));
      } else {
        console.log(chalk.red(`  ✗ Regressions detected against baseline ${regressionResult.baselineId}:`));
        for (const diff of regressionResult.diffs) {
          console.log(`    ${chalk.yellow('•')} ${diff.personaName} (${diff.personaIdentity}) flag ${chalk.bold(diff.flagName)} changed: ${chalk.dim(String(diff.baselineEnabled))} → ${chalk.bold(String(diff.currentEnabled))}`);
        }
      }
    }

    // Final summary
    console.log('\n' + '='.repeat(50));
    const isSuccess = policyResult.failedCount === 0 && (!regressionResult || !regressionResult.hasRegressions);

    if (isSuccess) {
      console.log(chalk.green.bold(`✓ TEST SUITE PASSED: ${policyResult.passedCount}/${policyResult.totalPolicies} policies passed.`));
    } else {
      console.log(chalk.red.bold(`✗ TEST SUITE FAILED: ${policyResult.failedCount} policies failed (${policyResult.criticalViolationsCount} critical).`));
    }

    if (savedBaselineId) {
      console.log(chalk.cyan(`ℹ Saved evaluation snapshot as baseline: ${savedBaselineId}`));
    }
  }

  const exitCode = policyResult.failedCount === 0 && (!regressionResult || !regressionResult.hasRegressions) ? 0 : 1;
  process.exit(exitCode);
}
