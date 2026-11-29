import { IFlagEvaluator } from '../adapter/adapter.interface.js';
import { EvaluationEngine } from '../evaluator/evaluation-engine.js';
import { PolicyEngine } from '../policies/policy-engine.js';
import { PolicyDefinition, PolicySuiteResult } from '../policies/policy-types.js';
import { EvaluationMatrix } from '../types.js';
import { JsonFileTestRunStorage } from './run-storage.js';
import {
  ITestRunStorage,
  ReplayComparisonResult,
  ReplayFeatureChange,
  TestRunRecord,
  TestRunSummary
} from './replay-types.js';

export class ReplayEngine {
  private readonly storage: ITestRunStorage;

  constructor(storage?: ITestRunStorage) {
    this.storage = storage ?? new JsonFileTestRunStorage();
  }

  public static generateRunId(): string {
    const now = new Date();
    const dateStr = now.toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
    const rand = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `run-${dateStr}-${rand}`;
  }

  public async saveRun(
    matrix: EvaluationMatrix,
    options?: {
      source?: 'cli' | 'dashboard' | 'api';
      policyResult?: PolicySuiteResult;
    }
  ): Promise<TestRunRecord> {
    const record: TestRunRecord = {
      id: ReplayEngine.generateRunId(),
      source: options?.source ?? 'api',
      createdAt: matrix.evaluatedAt || new Date().toISOString(),
      environment: matrix.environment,
      personas: matrix.personas,
      features: matrix.features,
      cells: matrix.cells,
      policyResult: options?.policyResult
    };

    await this.storage.save(record);
    return record;
  }

  public async listRuns(): Promise<TestRunSummary[]> {
    return this.storage.list();
  }

  public async getRun(id: string): Promise<TestRunRecord | null> {
    return this.storage.load(id);
  }

  /**
   * Replays a historical test run's exact persona identities and traits
   * against the currently configured Flagsmith environment, then compares
   * original evaluation results with current evaluation results.
   *
   * Note: This replays evaluation inputs against the live Flagsmith environment;
   * it does NOT restore historical Flagsmith flag/segment configuration.
   */
  public async replayRun(
    runId: string,
    evaluator: IFlagEvaluator,
    policies?: PolicyDefinition[]
  ): Promise<ReplayComparisonResult> {
    const originalRun = await this.storage.load(runId);
    if (!originalRun) {
      throw new Error(`Test run "${runId}" not found.`);
    }

    const evaluations = await evaluator.evaluatePersonas(originalRun.personas);
    const currentMatrix = EvaluationEngine.constructMatrix(originalRun.personas, evaluations);

    const currentPolicyResult = policies
      ? new PolicyEngine(policies).evaluate(evaluations)
      : undefined;

    const originalMatrix: EvaluationMatrix = {
      environment: originalRun.environment,
      evaluatedAt: originalRun.createdAt,
      features: originalRun.features,
      personas: originalRun.personas,
      cells: originalRun.cells
    };

    const changes = ReplayEngine.diffMatrices(originalMatrix, currentMatrix);

    return {
      runId: originalRun.id,
      replayMode: 'input_replay',
      note: 'Replayed saved persona identities and traits against the currently configured Flagsmith environment. Historical Flagsmith flag/segment configuration is not restored.',
      originalEvaluatedAt: originalRun.createdAt,
      replayedAt: new Date().toISOString(),
      originalEnvironment: originalRun.environment,
      currentEnvironment: currentMatrix.environment,
      hasChanges: changes.length > 0,
      totalChanges: changes.length,
      changes,
      originalMatrix,
      currentMatrix,
      originalPolicyResult: originalRun.policyResult,
      currentPolicyResult
    };
  }

  public static diffMatrices(
    original: EvaluationMatrix,
    current: EvaluationMatrix
  ): ReplayFeatureChange[] {
    const changes: ReplayFeatureChange[] = [];
    const personaNameMap = new Map<string, string>();

    for (const p of [...original.personas, ...current.personas]) {
      personaNameMap.set(p.identity, p.name);
    }

    const allPersonaIds = Array.from(
      new Set([...Object.keys(original.cells), ...Object.keys(current.cells)])
    );

    for (const personaId of allPersonaIds) {
      const personaName = personaNameMap.get(personaId) ?? personaId;
      const origFlags = original.cells[personaId] ?? {};
      const currFlags = current.cells[personaId] ?? {};

      const allFlags = Array.from(
        new Set([...Object.keys(origFlags), ...Object.keys(currFlags)])
      ).sort();

      for (const flagName of allFlags) {
        const oFlag = origFlags[flagName];
        const cFlag = currFlags[flagName];

        if (oFlag && !cFlag) {
          changes.push({
            personaIdentity: personaId,
            personaName,
            flagName,
            changeType: 'flag_removed',
            originalEnabled: oFlag.enabled,
            currentEnabled: null,
            originalValue: oFlag.value,
            currentValue: null,
            originalReason: oFlag.reason
          });
        } else if (!oFlag && cFlag) {
          changes.push({
            personaIdentity: personaId,
            personaName,
            flagName,
            changeType: 'flag_added',
            originalEnabled: null,
            currentEnabled: cFlag.enabled,
            originalValue: null,
            currentValue: cFlag.value,
            currentReason: cFlag.reason
          });
        } else if (oFlag && cFlag) {
          if (oFlag.enabled !== cFlag.enabled) {
            changes.push({
              personaIdentity: personaId,
              personaName,
              flagName,
              changeType: 'enabled_changed',
              originalEnabled: oFlag.enabled,
              currentEnabled: cFlag.enabled,
              originalValue: oFlag.value,
              currentValue: cFlag.value,
              originalReason: oFlag.reason,
              currentReason: cFlag.reason
            });
          } else if (oFlag.value !== cFlag.value) {
            changes.push({
              personaIdentity: personaId,
              personaName,
              flagName,
              changeType: 'value_changed',
              originalEnabled: oFlag.enabled,
              currentEnabled: cFlag.enabled,
              originalValue: oFlag.value,
              currentValue: cFlag.value,
              originalReason: oFlag.reason,
              currentReason: cFlag.reason
            });
          }
        }
      }
    }

    return changes;
  }
}
