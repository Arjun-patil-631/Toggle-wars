import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../config.js';

describe('CLI Configuration Loader', () => {
  beforeEach(() => {
    vi.stubEnv('FLAGSMITH_ENVIRONMENT_KEY', 'test-env-key-dummy-sdk');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('loads configuration with expected defaults and environment mappings', () => {
    const config = loadConfig();
    expect(config.flagsmith.apiUrl).toBeDefined();
    expect(config.flagsmith.environmentKey).toBe('test-env-key-dummy-sdk');
    expect(config.personasPath).toBe('./scenarios/personas.yml');
    expect(config.policiesPath).toBe('./scenarios/policies.yml');
    expect(config.dataDir).toBe('./.flagtripwire-data');
  });

  it('throws validation error when environment key is missing', () => {
    vi.stubEnv('FLAGSMITH_ENVIRONMENT_KEY', '');
    expect(() => loadConfig()).toThrow(/Environment SDK Key is required/);
  });
});
