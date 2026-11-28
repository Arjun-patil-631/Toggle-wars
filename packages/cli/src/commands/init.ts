import chalk from 'chalk';
import fs from 'fs';
import path from 'path';
import { stringify as stringifyYaml } from 'yaml';

export async function initCommand(options: { force?: boolean }): Promise<void> {
  const configPath = path.resolve(process.cwd(), '.flagtripwire.yml');

  if (fs.existsSync(configPath) && !options.force) {
    console.log(chalk.yellow(`ℹ .flagtripwire.yml already exists. Use --force to overwrite.`));
    return;
  }

  const defaultConfig = {
    flagsmith: {
      api_url: 'http://localhost:8000',
      environment_key: '${FLAGSMITH_ENVIRONMENT_KEY}'
    },
    personas: './scenarios/personas.yml',
    policies: './scenarios/policies.yml',
    data_dir: './.flagtripwire-data'
  };

  fs.writeFileSync(configPath, stringifyYaml(defaultConfig), 'utf-8');
  console.log(chalk.green(`✓ Created .flagtripwire.yml`));

  // Ensure scenarios directory exists
  const scenariosDir = path.resolve(process.cwd(), 'scenarios');
  if (!fs.existsSync(scenariosDir)) {
    fs.mkdirSync(scenariosDir, { recursive: true });
    console.log(chalk.green(`✓ Created scenarios/ directory`));
  }

  console.log(chalk.blue(`\nFlagTripwire initialized successfully!`));
  console.log(`Run ${chalk.cyan('flagtripwire validate')} to check your setup.`);
}
