import { config as loadDotenv } from 'dotenv';
import fs from 'fs';
import path from 'path';
import { parse as parseYaml } from 'yaml';
import { z } from 'zod';

export const FlagTripwireConfigSchema = z.object({
  flagsmith: z.object({
    apiUrl: z.string().default('http://localhost:8000'),
    environmentKey: z.string().min(1, 'Environment SDK Key is required')
  }),
  personasPath: z.string().default('./scenarios/personas.yml'),
  policiesPath: z.string().default('./scenarios/policies.yml'),
  dataDir: z.string().default('./.flagtripwire-data')
});
export type FlagTripwireConfig = z.infer<typeof FlagTripwireConfigSchema>;

export function loadConfig(customConfigPath?: string): FlagTripwireConfig {
  // Load .env first
  loadDotenv({ path: path.resolve(process.cwd(), '.env') });

  const configPath = customConfigPath
    ? path.resolve(process.cwd(), customConfigPath)
    : path.resolve(process.cwd(), '.flagtripwire.yml');

  let fileConfig: Record<string, unknown> = {};
  if (fs.existsSync(configPath)) {
    try {
      const content = fs.readFileSync(configPath, 'utf-8');
      fileConfig = parseYaml(content) || {};
    } catch (e) {
      // If parsing fails, fall back to environment
    }
  }

  const rawFlagsmith = (fileConfig.flagsmith as Record<string, unknown>) || {};

  const merged = {
    flagsmith: {
      apiUrl:
        process.env.FLAGSMITH_API_URL ||
        (rawFlagsmith.api_url as string) ||
        (rawFlagsmith.apiUrl as string) ||
        'http://localhost:8000',
      environmentKey:
        process.env.FLAGSMITH_ENVIRONMENT_KEY ||
        (rawFlagsmith.environment_key as string) ||
        (rawFlagsmith.environmentKey as string) ||
        ''
    },
    personasPath:
      (fileConfig.personas as string) ||
      (fileConfig.personasPath as string) ||
      process.env.FLAGTRIPWIRE_PERSONAS ||
      './scenarios/personas.yml',
    policiesPath:
      (fileConfig.policies as string) ||
      (fileConfig.policiesPath as string) ||
      process.env.FLAGTRIPWIRE_POLICIES ||
      './scenarios/policies.yml',
    dataDir:
      (fileConfig.data_dir as string) ||
      (fileConfig.dataDir as string) ||
      process.env.DATA_DIR ||
      './.flagtripwire-data'
  };

  return FlagTripwireConfigSchema.parse(merged);
}
