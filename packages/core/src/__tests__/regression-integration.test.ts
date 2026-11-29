import { config } from 'dotenv';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { FlagsmithCliAdapter } from '../adapter/flagsmith-adapter.js';
import { EvaluationEngine } from '../evaluator/evaluation-engine.js';
import { PersonaManager } from '../personas/persona-manager.js';
import { BaselineManager } from '../regression/baseline-manager.js';
import { RegressionComparator } from '../regression/regression-comparator.js';
import { EvaluationMatrix } from '../types.js';

config({ path: path.resolve(process.cwd(), '.env') });

const runIntegration = process.env.FLAGSMITH_INTEGRATION === 'true';
const apiUrl = process.env.FLAGSMITH_API_URL || 'http://localhost:8000';
const environmentKey = process.env.FLAGSMITH_ENVIRONMENT_KEY || '';

describe.skipIf(!runIntegration)('Regression Integration Tests against Live Flagsmith', () => {
  it('saves live evaluation as baseline and verifies compare against current live state produces 0 regressions', async () => {
    const adapter = new FlagsmithCliAdapter({ apiUrl, environmentKey });
    const evalEngine = new EvaluationEngine(adapter);
    const personaManager = await PersonaManager.loadFromYamlFile(
      path.resolve(process.cwd(), 'scenarios', 'personas.yml')
    );

    const personas = personaManager.getAll();
    const liveMatrix = await evalEngine.buildMatrix(personas);

    const baselineManager = new BaselineManager();
    const savedBaseline = await baselineManager.saveFromMatrix(liveMatrix, {
      name: 'CI Baseline - Milestone 4'
    });

    expect(savedBaseline.id).toBeDefined();

    // Comparing live state with the baseline just saved should have 0 diffs
    const comparison = RegressionComparator.compare(savedBaseline, liveMatrix);
    expect(comparison.hasRegressions).toBe(false);
    expect(comparison.totalDiffs).toBe(0);
    expect(comparison.diffs).toHaveLength(0);

    // Now simulate an unexpected configuration shift in Flagsmith evaluation:
    // e.g. Free Customer accidentally gets staff_refunds enabled
    const mutatedMatrix: EvaluationMatrix = {
      ...liveMatrix,
      cells: {
        ...liveMatrix.cells,
        free_customer: {
          ...liveMatrix.cells.free_customer,
          staff_refunds: {
            name: 'staff_refunds',
            enabled: true, // UNEXPECTED REGRESSION
            value: null,
            reason: 'TARGETING_MATCH'
          }
        }
      }
    };

    const regressionComparison = RegressionComparator.compare(savedBaseline, mutatedMatrix);
    expect(regressionComparison.hasRegressions).toBe(true);
    expect(regressionComparison.totalDiffs).toBe(1);

    const diff = regressionComparison.diffs[0];
    expect(diff.flagName).toBe('staff_refunds');
    expect(diff.personaIdentity).toBe('free_customer');
    expect(diff.baselineEnabled).toBe(false);
    expect(diff.currentEnabled).toBe(true);
    expect(diff.changeType).toBe('enabled_changed');
    expect(regressionComparison.affectedPersonas).toEqual(['free_customer']);
    expect(regressionComparison.affectedFeatures).toEqual(['staff_refunds']);
  }, 45000);
});
