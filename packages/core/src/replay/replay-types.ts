import { EvaluationMatrix, NormalizedFlag, Persona } from '../types.js';
import { PolicySuiteResult } from '../policies/policy-types.js';

export interface TestRunRecord {
  id: string;
  source: 'cli' | 'dashboard' | 'api';
  createdAt: string;
  environment: string;
  personas: Persona[];
  features: string[];
  cells: Record<string, Record<string, NormalizedFlag>>;
  policyResult?: PolicySuiteResult;
}

export interface TestRunSummary {
  id: string;
  source: 'cli' | 'dashboard' | 'api';
  createdAt: string;
  environment: string;
  personaCount: number;
  featureCount: number;
  passedPolicies: number;
  failedPolicies: number;
}

export type ReplayChangeType =
  | 'enabled_changed'
  | 'value_changed'
  | 'flag_added'
  | 'flag_removed';

export interface ReplayFeatureChange {
  personaIdentity: string;
  personaName: string;
  flagName: string;
  changeType: ReplayChangeType;
  originalEnabled: boolean | null;
  currentEnabled: boolean | null;
  originalValue: string | number | boolean | null;
  currentValue: string | number | boolean | null;
  originalReason?: string;
  currentReason?: string;
}

export interface ReplayComparisonResult {
  runId: string;
  replayMode: 'input_replay';
  note: string;
  originalEvaluatedAt: string;
  replayedAt: string;
  originalEnvironment: string;
  currentEnvironment: string;
  hasChanges: boolean;
  totalChanges: number;
  changes: ReplayFeatureChange[];
  originalMatrix: EvaluationMatrix;
  currentMatrix: EvaluationMatrix;
  originalPolicyResult?: PolicySuiteResult;
  currentPolicyResult?: PolicySuiteResult;
}

export interface ITestRunStorage {
  save(run: TestRunRecord): Promise<void>;
  load(id: string): Promise<TestRunRecord | null>;
  list(): Promise<TestRunSummary[]>;
  delete(id: string): Promise<boolean>;
}
