#!/usr/bin/env node
import { Command } from 'commander';
import { baselineCompareCommand, baselineListCommand, baselineSaveCommand } from '../commands/baseline.js';
import { initCommand } from '../commands/init.js';
import { reportCommand } from '../commands/report.js';
import { testCommand } from '../commands/test.js';
import { validateCommand } from '../commands/validate.js';

const program = new Command();

program
  .name('flagtripwire')
  .description('Feature-flag testing and regression-protection toolkit for self-hosted Flagsmith')
  .version('0.1.0');

program
  .command('init')
  .description('Initialize FlagTripwire configuration and directory structure')
  .option('-f, --force', 'Overwrite existing configuration')
  .action(initCommand);

program
  .command('validate')
  .description('Validate FlagTripwire configuration, personas, policies, and Flagsmith CLI connectivity')
  .action(validateCommand);

program
  .command('test')
  .description('Execute feature flag evaluations across personas and enforce policies')
  .option('--json', 'Output results in JSON format')
  .option('--baseline', 'Compare results against the latest saved baseline')
  .option('--save-baseline', 'Save this test evaluation as a new baseline')
  .action(testCommand);

const baseline = program.command('baseline').description('Manage evaluation baselines and detect regressions');

baseline
  .command('save')
  .description('Evaluate personas and save current state as a new baseline snapshot')
  .option('-n, --name <name>', 'Optional human-readable label for the baseline')
  .option('--json', 'Output snapshot in JSON format')
  .action(baselineSaveCommand);

baseline
  .command('compare')
  .description('Compare current Flagsmith evaluation against a saved baseline')
  .option('-b, --baseline-id <id>', 'Specific baseline ID to compare against (defaults to latest)')
  .option('--json', 'Output comparison in JSON format')
  .action(baselineCompareCommand);

baseline
  .command('list')
  .description('List all saved baselines')
  .option('--json', 'Output in JSON format')
  .action(baselineListCommand);

program
  .command('report')
  .description('Generate an evaluation and policy compliance report')
  .option('-f, --format <format>', 'Report format: terminal, json, or html', 'terminal')
  .option('-o, --output <path>', 'Output file path (for html format)')
  .option('-b, --baseline [id]', 'Baseline ID to compare against (or latest if omitted)')
  .action(reportCommand);

program.parse(process.argv);
