import {
  BaselineManager,
  EvaluationEngine,
  FlagsmithCliAdapter,
  JsonFileBaselineStorage,
  PersonaManager,
  PolicyEngine,
  PolicyParser,
  RegressionComparator
} from '@flagtripwire/core';
import chalk from 'chalk';
import path from 'path';
import { loadConfig } from '../config.js';

export async function baselineSaveCommand(options: { name?: string; json?: boolean }): Promise<void> {
  const config = loadConfig();
  const personaManager = await PersonaManager.loadFromYamlFile(path.resolve(process.cwd(), config.personasPath));
  const policies = await PolicyParser.loadFromFile(path.resolve(process.cwd(), config.policiesPath));

  const adapter = new FlagsmithCliAdapter({
    apiUrl: config.flagsmith.apiUrl,
    environmentKey: config.flagsmith.environmentKey
  });
  const engine = new EvaluationEngine(adapter);

  const personas = personaManager.getAll();
  const evaluations = await engine.evaluatePersonas(personas);
  const matrix = EvaluationEngine.constructMatrix(personas, evaluations);

  const policyEngine = new PolicyEngine(policies);
  const policyResult = policyEngine.evaluate(evaluations);

  const storage = new JsonFileBaselineStorage(path.resolve(process.cwd(), config.dataDir));
  const manager = new BaselineManager(storage);

  const snapshot = await manager.saveFromMatrix(matrix, {
    name: options.name || 'CLI Snapshot',
    policyResult
  });

  if (options.json) {
    console.log(JSON.stringify(snapshot, null, 2));
  } else {
    console.log(chalk.green(`\n✓ Baseline saved successfully!`));
    console.log(`  ID:           ${chalk.cyan(snapshot.id)}`);
    console.log(`  Name:         ${snapshot.name}`);
    console.log(`  Created At:   ${snapshot.createdAt}`);
    console.log(`  Personas:     ${snapshot.personas.length}`);
    console.log(`  Features:     ${snapshot.features.length}\n`);
  }
}

export async function baselineCompareCommand(options: {
  baselineId?: string;
  json?: boolean;
}): Promise<void> {
  const config = loadConfig();
  const storage = new JsonFileBaselineStorage(path.resolve(process.cwd(), config.dataDir));
  const manager = new BaselineManager(storage);

  const baseline = options.baselineId
    ? await manager.getBaseline(options.baselineId)
    : await manager.getLatestBaseline();

  if (!baseline) {
    const msg = options.baselineId
      ? `Baseline "${options.baselineId}" not found.`
      : `No baselines found. Run "flagtripwire baseline save" first.`;
    if (options.json) {
      console.log(JSON.stringify({ error: msg }));
    } else {
      console.log(chalk.red(`\n✗ ${msg}\n`));
    }
    process.exit(1);
  }

  const personaManager = await PersonaManager.loadFromYamlFile(path.resolve(process.cwd(), config.personasPath));
  const policies = await PolicyParser.loadFromFile(path.resolve(process.cwd(), config.policiesPath));

  const adapter = new FlagsmithCliAdapter({
    apiUrl: config.flagsmith.apiUrl,
    environmentKey: config.flagsmith.environmentKey
  });
  const engine = new EvaluationEngine(adapter);

  const personas = personaManager.getAll();
  const evaluations = await engine.evaluatePersonas(personas);
  const currentMatrix = EvaluationEngine.constructMatrix(personas, evaluations);

  const policyEngine = new PolicyEngine(policies);
  const policyResult = policyEngine.evaluate(evaluations);

  const comparison = RegressionComparator.compare(baseline, currentMatrix, policyResult);

  if (options.json) {
    console.log(JSON.stringify(comparison, null, 2));
  } else {
    console.log(chalk.bold(`\nBaseline Comparison`));
    console.log(`Baseline ID: ${chalk.cyan(baseline.id)} (${chalk.dim(baseline.createdAt)})\n`);

    if (!comparison.hasRegressions) {
      console.log(chalk.green.bold(`✓ No regressions detected. Current state perfectly matches baseline.\n`));
      process.exit(0);
    } else {
      console.log(chalk.red.bold(`✗ Regressions detected (${comparison.totalDiffs} differences found):`));
      for (const diff of comparison.diffs) {
        console.log(`  • [${chalk.yellow(diff.changeType)}] ${chalk.bold(diff.personaName)} (${diff.personaIdentity})`);
        console.log(`    Flag:     ${chalk.cyan(diff.flagName)}`);
        console.log(`    Baseline: ${chalk.dim(String(diff.baselineEnabled))}`);
        console.log(`    Current:  ${chalk.bold(String(diff.currentEnabled))}`);
        if (diff.currentReason) {
          console.log(`    Reason:   ${chalk.dim(diff.currentReason)}`);
        }
      }
      console.log('');
      process.exit(1);
    }
  }
}

export async function baselineListCommand(options: { json?: boolean }): Promise<void> {
  const config = loadConfig();
  const storage = new JsonFileBaselineStorage(path.resolve(process.cwd(), config.dataDir));
  const manager = new BaselineManager(storage);

  const list = await manager.listBaselines();

  if (options.json) {
    console.log(JSON.stringify(list, null, 2));
  } else {
    console.log(chalk.bold(`\nSaved Baselines (${list.length} total):\n`));
    if (list.length === 0) {
      console.log(chalk.dim(`  No baselines saved yet. Use "flagtripwire baseline save".\n`));
      return;
    }
    for (const b of list) {
      console.log(`  • ${chalk.cyan.bold(b.id)}`);
      console.log(`    Name:       ${b.name || 'Unnamed'}`);
      console.log(`    Date:       ${b.createdAt}`);
      console.log(`    Features:   ${b.featureCount} | Personas: ${b.personaCount}`);
    }
    console.log('');
  }
}
