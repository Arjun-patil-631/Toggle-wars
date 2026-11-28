import path from 'path';
import { describe, expect, it } from 'vitest';
import { PolicyEngine } from '../policies/policy-engine.js';
import { PolicyParser } from '../policies/policy-parser.js';
import { PolicyDefinition } from '../policies/policy-types.js';
import { PersonaEvaluation } from '../types.js';

describe('PolicyEngine (Unit Tests)', () => {
  it('correctly matches persona conditions', () => {
    const persona = {
      identity: 'user-1',
      name: 'Test User',
      traits: { plan: 'premium', role: 'customer', age: 30 }
    };

    // Scalar match
    expect(PolicyEngine.matchesConditions(persona, { plan: 'premium' })).toBe(true);
    expect(PolicyEngine.matchesConditions(persona, { plan: 'free' })).toBe(false);

    // Array match (OR)
    expect(PolicyEngine.matchesConditions(persona, { plan: ['free', 'premium'] })).toBe(true);
    expect(PolicyEngine.matchesConditions(persona, { plan: ['enterprise', 'starter'] })).toBe(false);

    // Multiple conditions (AND)
    expect(PolicyEngine.matchesConditions(persona, { plan: 'premium', role: 'customer' })).toBe(true);
    expect(PolicyEngine.matchesConditions(persona, { plan: 'premium', role: 'staff' })).toBe(false);

    // Empty conditions match all
    expect(PolicyEngine.matchesConditions(persona, {})).toBe(true);

    // Missing trait fails match
    expect(PolicyEngine.matchesConditions(persona, { nonExistentTrait: 'foo' })).toBe(false);
  });

  it('evaluates passing assertions with no violations', () => {
    const policy: PolicyDefinition = {
      id: 'POL-TEST-PASS',
      name: 'Ensure free users have no premium features',
      severity: 'high',
      when: { plan: 'free' },
      assert: { premium_feature: false }
    };

    const engine = new PolicyEngine([policy]);
    const evaluations: PersonaEvaluation[] = [
      {
        persona: { identity: 'free-1', name: 'Free User', traits: { plan: 'free' } },
        evaluatedAt: new Date().toISOString(),
        environment: 'dev',
        durationMs: 10,
        flags: {
          premium_feature: { name: 'premium_feature', enabled: false, value: null, reason: 'DEFAULT' }
        }
      }
    ];

    const result = engine.evaluate(evaluations);
    expect(result.totalPolicies).toBe(1);
    expect(result.passedCount).toBe(1);
    expect(result.failedCount).toBe(0);
    expect(result.allViolations).toHaveLength(0);
  });

  it('detects violations and populates detailed explanation', () => {
    const policy: PolicyDefinition = {
      id: 'POL-CRITICAL',
      name: 'No staff refunds for customers',
      severity: 'critical',
      when: { role: 'customer' },
      assert: { staff_refunds: false }
    };

    const engine = new PolicyEngine([policy]);
    const evaluations: PersonaEvaluation[] = [
      {
        persona: { identity: 'cust-leak', name: 'Customer Leak', traits: { role: 'customer' } },
        evaluatedAt: new Date().toISOString(),
        environment: 'dev',
        durationMs: 10,
        flags: {
          staff_refunds: { name: 'staff_refunds', enabled: true, value: null, reason: 'TARGETING_MATCH' }
        }
      }
    ];

    const result = engine.evaluate(evaluations);
    expect(result.passedCount).toBe(0);
    expect(result.failedCount).toBe(1);
    expect(result.criticalViolationsCount).toBe(1);
    expect(result.allViolations).toHaveLength(1);

    const v = result.allViolations[0];
    expect(v.policyId).toBe('POL-CRITICAL');
    expect(v.personaIdentity).toBe('cust-leak');
    expect(v.flagName).toBe('staff_refunds');
    expect(v.expected).toBe(false);
    expect(v.actual).toBe(true);
    expect(v.explanation).toContain('Customer Leak');
    expect(v.explanation).toContain('staff_refunds');
  });

  it('parses and serializes policies YAML file', async () => {
    const policiesPath = path.resolve(process.cwd(), 'scenarios', 'policies.yml');
    const policies = await PolicyParser.loadFromFile(policiesPath);

    expect(policies).toHaveLength(3);
    expect(policies[0].id).toBe('POL-001');
    expect(policies[0].severity).toBe('critical');
    expect(policies[1].id).toBe('POL-002');
    expect(policies[2].id).toBe('POL-003');

    const serialized = PolicyParser.toYaml(policies);
    const roundTripped = PolicyParser.parse(serialized);
    expect(roundTripped).toHaveLength(3);
  });
});
