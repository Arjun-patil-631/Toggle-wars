export interface HealthResponse {
  status: string;
  flagsmith: {
    healthy: boolean;
    apiUrl: string;
  };
  timestamp: string;
}

export interface Persona {
  identity: string;
  name: string;
  traits: Record<string, string | number | boolean>;
  group?: string;
}

export interface NormalizedFlag {
  name: string;
  enabled: boolean;
  value: string | number | boolean | null;
  reason: string;
}

export interface EvaluationMatrix {
  environment: string;
  evaluatedAt: string;
  features: string[];
  personas: Persona[];
  cells: Record<string, Record<string, NormalizedFlag>>;
}

export interface PolicyViolation {
  policyId: string;
  policyName: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  personaIdentity: string;
  personaName: string;
  flagName: string;
  expected: unknown;
  actual: unknown;
  explanation: string;
}

export interface PolicyResult {
  policy: {
    id: string;
    name: string;
    description?: string;
    severity: 'critical' | 'high' | 'medium' | 'low';
    when: Record<string, unknown>;
    assert: Record<string, unknown>;
  };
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
  results: PolicyResult[];
  allViolations: PolicyViolation[];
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

export interface FlagDiff {
  flagName: string;
  personaIdentity: string;
  personaName: string;
  changeType: 'enabled_changed' | 'value_changed' | 'flag_added' | 'flag_removed';
  baselineEnabled: boolean | null;
  currentEnabled: boolean | null;
  baselineValue: unknown;
  currentValue: unknown;
  baselineReason?: string;
  currentReason?: string;
}

export interface RegressionComparison {
  baselineId: string;
  baselineCreatedAt: string;
  comparedAt: string;
  hasRegressions: boolean;
  totalDiffs: number;
  diffs: FlagDiff[];
  affectedPersonas: string[];
  affectedFeatures: string[];
}

export interface StatsResponse {
  flagsmith: {
    healthy: boolean;
    apiUrl: string;
  };
  evaluated: boolean;
  stats: {
    totalFlags: number;
    totalPersonas: number;
    totalPolicies: number;
    passedPolicies: number;
    failedPolicies: number;
    passRate: number | null;
    totalBaselines: number;
    criticalViolations: number;
    highViolations: number;
  };
  latestViolations: PolicyViolation[];
  lastEvaluatedAt: string | null;
}

const API_BASE = '/api';

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const errorText = await res.text();
    let msg = `Request failed with HTTP ${res.status}`;
    try {
      const parsed = JSON.parse(errorText);
      msg = parsed.error || parsed.message || msg;
    } catch {
      if (errorText) msg = errorText;
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export async function fetchHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE}/health`);
  return handleResponse<HealthResponse>(res);
}

export async function fetchStats(): Promise<StatsResponse> {
  const res = await fetch(`${API_BASE}/stats`);
  return handleResponse<StatsResponse>(res);
}

export async function fetchPersonas(): Promise<{ personas: Persona[] }> {
  const res = await fetch(`${API_BASE}/personas`);
  return handleResponse<{ personas: Persona[] }>(res);
}

export async function createPersona(persona: Persona): Promise<{ persona: Persona }> {
  const res = await fetch(`${API_BASE}/personas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(persona)
  });
  return handleResponse<{ persona: Persona }>(res);
}

export async function deletePersona(identity: string): Promise<void> {
  const res = await fetch(`${API_BASE}/personas/${identity}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function triggerEvaluation(): Promise<{ matrix: EvaluationMatrix; policyResult: PolicySuiteResult }> {
  const res = await fetch(`${API_BASE}/evaluate`, { method: 'POST' });
  return handleResponse<{ matrix: EvaluationMatrix; policyResult: PolicySuiteResult }>(res);
}

export async function fetchMatrix(): Promise<{ matrix: EvaluationMatrix }> {
  const res = await fetch(`${API_BASE}/matrix`);
  return handleResponse<{ matrix: EvaluationMatrix }>(res);
}

export async function fetchPolicies(): Promise<{ policies: PolicyResult['policy'][]; latestResult: PolicySuiteResult | null }> {
  const res = await fetch(`${API_BASE}/policies`);
  return handleResponse<{ policies: PolicyResult['policy'][]; latestResult: PolicySuiteResult | null }>(res);
}

export async function fetchBaselines(): Promise<{ baselines: BaselineSummary[] }> {
  const res = await fetch(`${API_BASE}/baselines`);
  return handleResponse<{ baselines: BaselineSummary[] }>(res);
}

export async function saveBaseline(name?: string): Promise<{ baseline: unknown }> {
  const res = await fetch(`${API_BASE}/baselines`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name })
  });
  return handleResponse<{ baseline: unknown }>(res);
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

export interface ReplayFeatureChange {
  personaIdentity: string;
  personaName: string;
  flagName: string;
  changeType: 'enabled_changed' | 'value_changed' | 'flag_added' | 'flag_removed';
  originalEnabled: boolean | null;
  currentEnabled: boolean | null;
  originalValue: unknown;
  currentValue: unknown;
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

export async function compareBaseline(baselineId?: string): Promise<{ comparison: RegressionComparison }> {
  const res = await fetch(`${API_BASE}/baselines/compare`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ baselineId })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function fetchRuns(): Promise<{ runs: TestRunSummary[] }> {
  const res = await fetch(`${API_BASE}/runs`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function fetchRun(id: string): Promise<{ run: TestRunRecord }> {
  const res = await fetch(`${API_BASE}/runs/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function replayRun(id: string): Promise<{ comparison: ReplayComparisonResult }> {
  const res = await fetch(`${API_BASE}/runs/${encodeURIComponent(id)}/replay`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
