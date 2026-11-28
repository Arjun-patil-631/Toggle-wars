import { z } from 'zod';
import { EvaluationMatrix, NormalizedFlag, Persona } from '../types.js';
import { PolicySuiteResult, PolicyViolation } from '../policies/policy-types.js';

export const FlagChangeTypeSchema = z.enum([
  'enabled_changed',
  'value_changed',
  'flag_added',
  'flag_removed'
]);
export type FlagChangeType = z.infer<typeof FlagChangeTypeSchema>;

export interface FlagDiff {
  flagName: string;
  personaIdentity: string;
  personaName: string;
  changeType: FlagChangeType;
  baselineEnabled: boolean | null;
  currentEnabled: boolean | null;
  baselineValue: string | number | boolean | null;
  currentValue: string | number | boolean | null;
  baselineReason?: string;
  currentReason?: string;
}

export interface BaselineSnapshot {
  id: string;
  name?: string;
  createdAt: string;
  environment: string;
  personas: Persona[];
  features: string[];
  cells: Record<string, Record<string, NormalizedFlag>>; // identity -> flagName -> flag
  policyResult?: PolicySuiteResult;
  metadata?: Record<string, unknown>;
}

export interface BaselineSummary {
  id: string;
  name?: string;
  createdAt: string;
  environment: string;
  personaCount: number;
  featureCount: number;
  policyViolationsCount: number;
}

export interface RegressionComparisonResult {
  baselineId: string;
  baselineCreatedAt: string;
  comparedAt: string;
  environment: string;
  hasRegressions: boolean;
  totalDiffs: number;
  diffs: FlagDiff[];
  affectedPersonas: string[];
  affectedFeatures: string[];
  newPolicyViolations: PolicyViolation[];
  resolvedPolicyViolations: PolicyViolation[];
}

export interface IBaselineStorage {
  save(snapshot: BaselineSnapshot): Promise<void>;
  load(id: string): Promise<BaselineSnapshot | null>;
  list(): Promise<BaselineSummary[]>;
  getLatest(): Promise<BaselineSnapshot | null>;
  delete(id: string): Promise<boolean>;
}
