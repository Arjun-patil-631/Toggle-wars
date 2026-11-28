import { EvaluationMatrix } from '../types.js';
import { PolicySuiteResult, PolicyViolation } from '../policies/policy-types.js';
import {
  BaselineSnapshot,
  FlagDiff,
  RegressionComparisonResult
} from './regression-types.js';

export class RegressionComparator {
  /**
   * Compares a historical baseline snapshot with a current evaluation matrix.
   */
  public static compare(
    baseline: BaselineSnapshot,
    current: EvaluationMatrix,
    currentPolicyResult?: PolicySuiteResult
  ): RegressionComparisonResult {
    const diffs: FlagDiff[] = [];
    const affectedPersonasSet = new Set<string>();
    const affectedFeaturesSet = new Set<string>();

    // Map personas by identity for quick lookup
    const personaMap = new Map<string, string>();
    for (const p of [...baseline.personas, ...current.personas]) {
      personaMap.set(p.identity, p.name);
    }

    // Union of all persona identities in baseline and current
    const allPersonaIds = Array.from(
      new Set([...Object.keys(baseline.cells), ...Object.keys(current.cells)])
    );

    for (const personaId of allPersonaIds) {
      const personaName = personaMap.get(personaId) ?? personaId;
      const baselineFlags = baseline.cells[personaId] ?? {};
      const currentFlags = current.cells[personaId] ?? {};

      // Union of all features for this persona
      const allFeatureNames = Array.from(
        new Set([...Object.keys(baselineFlags), ...Object.keys(currentFlags)])
      );

      for (const flagName of allFeatureNames) {
        const bFlag = baselineFlags[flagName];
        const cFlag = currentFlags[flagName];

        if (bFlag && !cFlag) {
          // Flag existed in baseline but was removed in current
          diffs.push({
            flagName,
            personaIdentity: personaId,
            personaName,
            changeType: 'flag_removed',
            baselineEnabled: bFlag.enabled,
            currentEnabled: null,
            baselineValue: bFlag.value,
            currentValue: null,
            baselineReason: bFlag.reason
          });
          affectedPersonasSet.add(personaId);
          affectedFeaturesSet.add(flagName);
        } else if (!bFlag && cFlag) {
          // Flag was added in current
          diffs.push({
            flagName,
            personaIdentity: personaId,
            personaName,
            changeType: 'flag_added',
            baselineEnabled: null,
            currentEnabled: cFlag.enabled,
            baselineValue: null,
            currentValue: cFlag.value,
            currentReason: cFlag.reason
          });
          affectedPersonasSet.add(personaId);
          affectedFeaturesSet.add(flagName);
        } else if (bFlag && cFlag) {
          // Flag exists in both: check for enabled change or value change
          if (bFlag.enabled !== cFlag.enabled) {
            diffs.push({
              flagName,
              personaIdentity: personaId,
              personaName,
              changeType: 'enabled_changed',
              baselineEnabled: bFlag.enabled,
              currentEnabled: cFlag.enabled,
              baselineValue: bFlag.value,
              currentValue: cFlag.value,
              baselineReason: bFlag.reason,
              currentReason: cFlag.reason
            });
            affectedPersonasSet.add(personaId);
            affectedFeaturesSet.add(flagName);
          } else if (bFlag.value !== cFlag.value) {
            diffs.push({
              flagName,
              personaIdentity: personaId,
              personaName,
              changeType: 'value_changed',
              baselineEnabled: bFlag.enabled,
              currentEnabled: cFlag.enabled,
              baselineValue: bFlag.value,
              currentValue: cFlag.value,
              baselineReason: bFlag.reason,
              currentReason: cFlag.reason
            });
            affectedPersonasSet.add(personaId);
            affectedFeaturesSet.add(flagName);
          }
        }
      }
    }

    // Compute policy differences (new vs resolved violations)
    const baselineViolations = baseline.policyResult?.allViolations ?? [];
    const currentViolations = currentPolicyResult?.allViolations ?? [];

    const newPolicyViolations: PolicyViolation[] = [];
    const resolvedPolicyViolations: PolicyViolation[] = [];

    const violationKey = (v: PolicyViolation) => `${v.policyId}:${v.personaIdentity}:${v.flagName}`;
    const baselineViolationKeys = new Set(baselineViolations.map(violationKey));
    const currentViolationKeys = new Set(currentViolations.map(violationKey));

    for (const v of currentViolations) {
      if (!baselineViolationKeys.has(violationKey(v))) {
        newPolicyViolations.push(v);
      }
    }

    for (const v of baselineViolations) {
      if (!currentViolationKeys.has(violationKey(v))) {
        resolvedPolicyViolations.push(v);
      }
    }

    return {
      baselineId: baseline.id,
      baselineCreatedAt: baseline.createdAt,
      comparedAt: new Date().toISOString(),
      environment: current.environment,
      hasRegressions: diffs.length > 0 || newPolicyViolations.length > 0,
      totalDiffs: diffs.length,
      diffs,
      affectedPersonas: Array.from(affectedPersonasSet).sort(),
      affectedFeatures: Array.from(affectedFeaturesSet).sort(),
      newPolicyViolations,
      resolvedPolicyViolations
    };
  }
}
