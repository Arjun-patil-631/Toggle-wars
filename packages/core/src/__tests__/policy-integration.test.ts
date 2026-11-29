import { config } from 'dotenv';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { FlagsmithCliAdapter } from '../adapter/flagsmith-adapter.js';
import { EvaluationEngine } from '../evaluator/evaluation-engine.js';
import { PersonaManager } from '../personas/persona-manager.js';
import { PolicyEngine } from '../policies/policy-engine.js';
import { PolicyParser } from '../policies/policy-parser.js';

config({ path: path.resolve(process.cwd(), '.env') });

const runIntegration = process.env.FLAGSMITH_INTEGRATION === 'true';
const apiUrl = process.env.FLAGSMITH_API_URL || 'http://localhost:8000';
const environmentKey = process.env.FLAGSMITH_ENVIRONMENT_KEY || '';

describe.skipIf(!runIntegration)('Policy Integration Tests against Live Flagsmith', () => {
  it('evaluates scenarios/policies.yml against live evaluations and confirms all PASS in baseline state', async () => {
    const adapter = new FlagsmithCliAdapter({ apiUrl, environmentKey });
    const evalEngine = new EvaluationEngine(adapter);

    const personaManager = await PersonaManager.loadFromYamlFile(
      path.resolve(process.cwd(), 'scenarios', 'personas.yml')
    );
    const policies = await PolicyParser.loadFromFile(
      path.resolve(process.cwd(), 'scenarios', 'policies.yml')
    );

    const personas = personaManager.getAll();
    const evaluations = await evalEngine.evaluatePersonas(personas);

    const policyEngine = new PolicyEngine(policies);
    const suiteResult = policyEngine.evaluate(evaluations);

    // In current healthy Flagsmith configuration, all 3 policies should PASS
    expect(suiteResult.totalPolicies).toBe(3);
    expect(suiteResult.passedCount).toBe(3);
    expect(suiteResult.failedCount).toBe(0);
    expect(suiteResult.criticalViolationsCount).toBe(0);
    expect(suiteResult.allViolations).toHaveLength(0);
  }, 45000);

  it('reliably catches deliberate targeting regression with correct persona, flag, and critical severity', () => {
    // Simulate a deliberate targeting regression where staff_refunds is accidentally enabled for a customer
    const mockEvaluations = [
      {
        persona: {
          identity: 'free_customer',
          name: 'Free Customer',
          traits: { plan: 'free', role: 'customer', beta: false }
        },
        evaluatedAt: new Date().toISOString(),
        environment: 'dev',
        durationMs: 20,
        flags: {
          staff_refunds: {
            name: 'staff_refunds',
            enabled: true, // DELIBERATE REGRESSION: customer receives staff refunds!
            value: null,
            reason: 'TARGETING_MATCH; segment=Misconfigured'
          },
          new_checkout: { name: 'new_checkout', enabled: false, value: null, reason: 'DEFAULT' },
          ai_recommendations: { name: 'ai_recommendations', enabled: false, value: null, reason: 'DEFAULT' }
        }
      }
    ];

    const policyEngine = new PolicyEngine([
      {
        id: 'POL-001',
        name: 'Protect staff refund access',
        severity: 'critical',
        when: { role: 'customer' },
        assert: { staff_refunds: false }
      }
    ]);

    const result = policyEngine.evaluate(mockEvaluations);

    expect(result.failedCount).toBe(1);
    expect(result.criticalViolationsCount).toBe(1);
    expect(result.allViolations).toHaveLength(1);

    const violation = result.allViolations[0];
    expect(violation.policyId).toBe('POL-001');
    expect(violation.personaIdentity).toBe('free_customer');
    expect(violation.flagName).toBe('staff_refunds');
    expect(violation.expected).toBe(false);
    expect(violation.actual).toBe(true);
    expect(violation.severity).toBe('critical');
    expect(violation.explanation).toContain('Free Customer');
    expect(violation.explanation).toContain('asserted staff_refunds=false');
  });
});
