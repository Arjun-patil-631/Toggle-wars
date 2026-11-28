import fs from 'node:fs';
import path from 'node:path';
import chalk from 'chalk';
import {
  EvaluationEngine,
  FlagsmithCliAdapter,
  PersonaManager,
  PolicyEngine,
  PolicyParser,
  BaselineManager,
  JsonFileBaselineStorage,
  RegressionComparator,
  generateHtmlReport
} from '@flagtripwire/core';
import { loadConfig } from '../config.js';
import { testCommand } from './test.js';

export interface ReportCommandOptions {
  format?: 'terminal' | 'json' | 'html';
  output?: string;
  baseline?: string;
}

export async function reportCommand(options: ReportCommandOptions): Promise<void> {
  const format = options.format || 'terminal';

  if (format !== 'html') {
    await testCommand({
      json: format === 'json',
      baseline: !!options.baseline
    });
    return;
  }

  const config = loadConfig();
  const personaManager = await PersonaManager.loadFromYamlFile(path.resolve(process.cwd(), config.personasPath));
  const policies = await PolicyParser.loadFromFile(path.resolve(process.cwd(), config.policiesPath));
  const personas = personaManager.getAll();

  const adapter = new FlagsmithCliAdapter({
    apiUrl: config.flagsmith.apiUrl,
    environmentKey: config.flagsmith.environmentKey
  });

  const evaluationEngine = new EvaluationEngine(adapter);

  console.log(chalk.bold.hex('#7c3aed')('FlagTripwire') + ' Generating HTML Safety Audit Report...');

  const evaluations = await evaluationEngine.evaluatePersonas(personas);
  const matrix = EvaluationEngine.constructMatrix(personas, evaluations);

  const policyEngine = new PolicyEngine(policies);
  const policyResult = policyEngine.evaluate(evaluations);

  const storage = new JsonFileBaselineStorage(path.resolve(process.cwd(), config.dataDir));
  const baselineManager = new BaselineManager(storage);

  let regressionResult = null;
  if (options.baseline) {
    const isExplicitId = typeof options.baseline === 'string' && options.baseline !== 'true' && options.baseline !== 'latest';
    const baseline = isExplicitId
      ? await baselineManager.getBaseline(options.baseline)
      : await baselineManager.getLatestBaseline();
    if (baseline) {
      regressionResult = RegressionComparator.compare(baseline, matrix, policyResult);
    }
  }

  const html = generateHtmlReport({
    title: 'FlagTripwire Audit Report',
    generatedAt: new Date().toISOString(),
    environment: config.flagsmith.apiUrl,
    matrix,
    policyResult,
    regressionResult
  });

  const outputPath = options.output || 'flagtripwire-report.html';
  fs.writeFileSync(path.resolve(outputPath), html, 'utf-8');

  console.log(chalk.green(`\n✓ HTML report successfully generated at: ${chalk.bold(outputPath)}`));
  console.log(`Open in browser to inspect interactive policy and matrix breakdown.\n`);
}
