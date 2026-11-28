import { describe, expect, it } from 'vitest';
import { loadConfig } from '../config.js';

describe('CLI Configuration Loader', () => {
  it('loads configuration with expected defaults and environment mappings', () => {
    const config = loadConfig();
    expect(config.flagsmith.apiUrl).toBeDefined();
    expect(config.personasPath).toBe('./scenarios/personas.yml');
    expect(config.policiesPath).toBe('./scenarios/policies.yml');
    expect(config.dataDir).toBe('./.flagtripwire-data');
  });
});
