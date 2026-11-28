import { Persona, PersonaEvaluation } from '../types.js';
import {
  PolicyAssertionValue,
  PolicyConditionValue,
  PolicyDefinition,
  PolicyResult,
  PolicySuiteResult,
  PolicyViolation
} from './policy-types.js';

export class PolicyEngine {
  private policies: PolicyDefinition[] = [];

  constructor(initialPolicies: PolicyDefinition[] = []) {
    this.policies = [...initialPolicies];
  }

  public setPolicies(policies: PolicyDefinition[]): void {
    this.policies = [...policies];
  }

  public getPolicies(): PolicyDefinition[] {
    return [...this.policies];
  }

  /**
   * Tests whether a persona satisfies the `when` condition block of a policy.
   */
  public static matchesConditions(
    persona: Persona,
    conditions: Record<string, PolicyConditionValue>
  ): boolean {
    const conditionKeys = Object.keys(conditions);
    if (conditionKeys.length === 0) {
      return true; // Empty 'when' matches all personas
    }

    for (const key of conditionKeys) {
      const expected = conditions[key];
      const actual = persona.traits[key];

      if (actual === undefined) {
        return false;
      }

      if (Array.isArray(expected)) {
        if (!expected.includes(actual)) {
          return false;
        }
      } else {
        if (actual !== expected) {
          return false;
        }
      }
    }

    return true;
  }

  /**
   * Evaluates all configured policies against a list of persona evaluation results.
   */
  public evaluate(evaluations: PersonaEvaluation[]): PolicySuiteResult {
    const allViolations: PolicyViolation[] = [];
    const results: PolicyResult[] = [];

    let passedCount = 0;
    let failedCount = 0;
    let criticalViolationsCount = 0;
    let highViolationsCount = 0;
    let mediumViolationsCount = 0;
    let lowViolationsCount = 0;

    for (const policy of this.policies) {
      const violations: PolicyViolation[] = [];
      let matchedCount = 0;

      for (const evaluation of evaluations) {
        if (!PolicyEngine.matchesConditions(evaluation.persona, policy.when)) {
          continue;
        }

        matchedCount++;

        for (const [flagName, expected] of Object.entries(policy.assert)) {
          const flag = evaluation.flags[flagName];
          const isViolation = PolicyEngine.checkAssertion(flag, expected);

          if (isViolation) {
            const actualValue = typeof expected === 'boolean'
              ? (flag ? flag.enabled : false)
              : (flag ? flag.value : null);

            const explanation = PolicyEngine.generateExplanation(
              policy,
              evaluation.persona,
              flagName,
              expected,
              actualValue
            );

            const violation: PolicyViolation = {
              policyId: policy.id,
              policyName: policy.name,
              severity: policy.severity,
              personaIdentity: evaluation.persona.identity,
              personaName: evaluation.persona.name,
              flagName,
              expected,
              actual: actualValue,
              explanation
            };

            violations.push(violation);
            allViolations.push(violation);

            switch (policy.severity) {
              case 'critical':
                criticalViolationsCount++;
                break;
              case 'high':
                highViolationsCount++;
                break;
              case 'medium':
                mediumViolationsCount++;
                break;
              case 'low':
                lowViolationsCount++;
                break;
            }
          }
        }
      }

      const status = violations.length === 0 ? 'pass' : 'fail';
      if (status === 'pass') {
        passedCount++;
      } else {
        failedCount++;
      }

      results.push({
        policy,
        status,
        matchedPersonasCount: matchedCount,
        violations
      });
    }

    return {
      evaluatedAt: new Date().toISOString(),
      totalPolicies: this.policies.length,
      passedCount,
      failedCount,
      criticalViolationsCount,
      highViolationsCount,
      mediumViolationsCount,
      lowViolationsCount,
      results,
      allViolations
    };
  }

  private static checkAssertion(
    flag: { enabled: boolean; value: string | number | boolean | null } | undefined,
    expected: PolicyAssertionValue
  ): boolean {
    // If checking enabled status (boolean assertion)
    if (typeof expected === 'boolean') {
      const actualEnabled = flag ? flag.enabled : false;
      return actualEnabled !== expected;
    }

    // If checking specific multivariate value
    const actualValue = flag ? flag.value : null;
    return actualValue !== expected;
  }

  private static generateExplanation(
    policy: PolicyDefinition,
    persona: Persona,
    flagName: string,
    expected: PolicyAssertionValue,
    actual: boolean | string | number | null
  ): string {
    const whenSummary = Object.entries(policy.when)
      .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
      .join(', ');

    return `Persona "${persona.name}" (${persona.identity}) with traits [${whenSummary || 'all'}] received ${flagName}=${JSON.stringify(actual)}, but policy "${policy.name}" (${policy.id}) asserted ${flagName}=${JSON.stringify(expected)}.`;
  }
}
