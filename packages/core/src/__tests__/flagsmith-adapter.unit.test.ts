import { describe, expect, it } from 'vitest';
import { FlagsmithCliAdapter } from '../adapter/flagsmith-adapter.js';

describe('FlagsmithCliAdapter (parser unit test with fixture)', () => {
  it('parses real Flagsmith CLI v2 JSON schema output fixture', () => {
    const adapter = new FlagsmithCliAdapter({
      apiUrl: 'http://localhost:8000',
      environmentKey: 'test-key'
    });

    const fixture = JSON.stringify({
      $schema: 'https://raw.githubusercontent.com/Flagsmith/flagsmith/main/sdk/evaluation-result.json',
      flags: {
        new_checkout: {
          name: 'new_checkout',
          enabled: true,
          value: null,
          reason: 'TARGETING_MATCH; segment=Premium Users'
        },
        staff_refunds: {
          name: 'staff_refunds',
          enabled: false,
          value: null,
          reason: 'DEFAULT'
        }
      }
    });

    // Access private parser for deterministic fixture testing
    const parsed = (adapter as unknown as { parseResponse: (s: string) => { flags: Record<string, unknown> } }).parseResponse(fixture);

    expect(parsed.flags).toBeDefined();
    expect(parsed.flags['new_checkout']).toBeDefined();
    expect((parsed.flags['new_checkout'] as { enabled: boolean }).enabled).toBe(true);
    expect((parsed.flags['staff_refunds'] as { enabled: boolean }).enabled).toBe(false);
  });

  it('handles extraneous CLI log text before or after JSON', () => {
    const adapter = new FlagsmithCliAdapter({
      apiUrl: 'http://localhost:8000',
      environmentKey: 'test-key'
    });

    const outputWithNoise = `
[info] Connecting to Flagsmith...
{
  "flags": {
    "beta_editor": {
      "name": "beta_editor",
      "enabled": true,
      "value": "v2",
      "reason": "TARGETING_MATCH"
    }
  }
}
[info] Done evaluating flags.
`;

    const parsed = (adapter as unknown as { parseResponse: (s: string) => { flags: Record<string, { value: unknown }> } }).parseResponse(outputWithNoise);
    expect(parsed.flags['beta_editor'].value).toBe('v2');
  });

  it('checkHealth returns false when Flagsmith API is unreachable', async () => {
    const adapter = new FlagsmithCliAdapter({
      apiUrl: 'http://127.0.0.1:59999',
      environmentKey: 'test-key',
      timeoutMs: 2000
    });

    const healthy = await adapter.checkHealth();
    expect(healthy).toBe(false);
  });
});
