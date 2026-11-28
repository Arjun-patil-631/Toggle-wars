import { z } from 'zod';
import { TraitValueSchema } from '../types.js';

export const PolicySeveritySchema = z.enum(['critical', 'high', 'medium', 'low']);
export type PolicySeverity = z.infer<typeof PolicySeveritySchema>;

export const PolicyConditionValueSchema = z.union([
  TraitValueSchema,
  z.array(TraitValueSchema)
]);
export type PolicyConditionValue = z.infer<typeof PolicyConditionValueSchema>;

export const PolicyAssertionValueSchema = z.union([
  z.boolean(),
  z.string(),
  z.number(),
  z.null()
]);
export type PolicyAssertionValue = z.infer<typeof PolicyAssertionValueSchema>;

export const PolicyDefinitionSchema = z.object({
  id: z.string().min(1, 'Policy ID is required'),
  name: z.string().min(1, 'Policy name is required'),
  description: z.string().optional(),
  severity: PolicySeveritySchema.default('high'),
  when: z.record(PolicyConditionValueSchema).default({}),
  assert: z.record(PolicyAssertionValueSchema)
});
export type PolicyDefinition = z.infer<typeof PolicyDefinitionSchema>;

export const PoliciesFileSchema = z.object({
  policies: z.array(PolicyDefinitionSchema)
});
export type PoliciesFile = z.infer<typeof PoliciesFileSchema>;

export interface PolicyViolation {
  policyId: string;
  policyName: string;
  severity: PolicySeverity;
  personaIdentity: string;
  personaName: string;
  flagName: string;
  expected: PolicyAssertionValue;
  actual: boolean | string | number | null;
  explanation: string;
}

export interface PolicyResult {
  policy: PolicyDefinition;
  status: 'pass' | 'fail';
  matchedPersonasCount: number;
  violations: PolicyViolation[];
}

export interface PolicySuiteResult {
  evaluatedAt: string;
  totalPolicies: number;
  passedCount: number;
  failedCount: number;
  criticalViolationsCount: number;
  highViolationsCount: number;
  mediumViolationsCount: number;
  lowViolationsCount: number;
  results: PolicyResult[];
  allViolations: PolicyViolation[];
}
