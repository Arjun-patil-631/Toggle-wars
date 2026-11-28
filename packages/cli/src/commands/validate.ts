import { FlagsmithCliAdapter, PersonaManager, PolicyParser } from '@flagtripwire/core';
import chalk from 'chalk';
import fs from 'fs';
import path from 'path';
import { loadConfig } from '../config.js';

export async function validateCommand(): Promise<void> {
  console.log(chalk.bold(`\nFlagTripwire Configuration Validation\n`));
  let hasErrors = false;

  // 1. Config loading
  let config;
  try {
    config = loadConfig();
    console.log(chalk.green(`✓ Configuration loaded successfully`));
    console.log(`  Flagsmith API:    ${chalk.cyan(config.flagsmith.apiUrl)}`);
    const keySet = config.flagsmith.environmentKey.length > 0;
    const keyType = config.flagsmith.environmentKey.startsWith('ser.') ? 'server-side key' : 'client-side key';
    const keyDisplay = keySet ? chalk.green(`✓ set (${keyType})`) : chalk.red('✗ NOT SET');
    console.log(`  Environment Key:  ${keyDisplay}`);
  } catch (err) {
    console.log(chalk.red(`✗ Failed to load configuration: ${(err as Error).message}`));
    hasErrors = true;
    return;
  }

  // 2. Personas file
  const personasPath = path.resolve(process.cwd(), config.personasPath);
  if (fs.existsSync(personasPath)) {
    try {
      const pm = await PersonaManager.loadFromYamlFile(personasPath);
      const personas = pm.getAll();
      console.log(chalk.green(`✓ Personas file valid: ${config.personasPath} (${personas.length} personas loaded)`));
    } catch (err) {
      console.log(chalk.red(`✗ Personas file invalid: ${(err as Error).message}`));
      hasErrors = true;
    }
  } else {
    console.log(chalk.red(`✗ Personas file not found at: ${personasPath}`));
    hasErrors = true;
  }

  // 3. Policies file
  const policiesPath = path.resolve(process.cwd(), config.policiesPath);
  if (fs.existsSync(policiesPath)) {
    try {
      const policies = await PolicyParser.loadFromFile(policiesPath);
      console.log(chalk.green(`✓ Policies file valid: ${config.policiesPath} (${policies.length} policies loaded)`));
    } catch (err) {
      console.log(chalk.red(`✗ Policies file invalid: ${(err as Error).message}`));
      hasErrors = true;
    }
  } else {
    console.log(chalk.red(`✗ Policies file not found at: ${policiesPath}`));
    hasErrors = true;
  }

  // 4. Flagsmith CLI connectivity
  try {
    const adapter = new FlagsmithCliAdapter({
      apiUrl: config.flagsmith.apiUrl,
      environmentKey: config.flagsmith.environmentKey
    });
    const isHealthy = await adapter.checkHealth();
    if (isHealthy) {
      console.log(chalk.green(`✓ Flagsmith CLI binary operational`));
    } else {
      console.log(chalk.yellow(`⚠ Flagsmith CLI binary health check returned false`));
    }
  } catch (err) {
    console.log(chalk.red(`✗ Flagsmith CLI connection check failed: ${(err as Error).message}`));
    hasErrors = true;
  }

  console.log('');
  if (hasErrors) {
    console.log(chalk.red(`Validation failed with errors. Please fix the issues above.\n`));
    process.exit(1);
  } else {
    console.log(chalk.green(`All validation checks passed! Ready to test.\n`));
  }
}
