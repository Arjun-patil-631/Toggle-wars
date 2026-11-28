import fs from 'fs/promises';
import path from 'path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BaselineManager } from '../regression/baseline-manager.js';
import { JsonFileBaselineStorage } from '../regression/baseline-storage.js';
import { RegressionComparator } from '../regression/regression-comparator.js';
import { EvaluationMatrix } from '../types.js';

const TEST_DATA_DIR = path.resolve(process.cwd(), '.flagtripwire-test-data');

describe('Regression System (Unit Tests)', () => {
  let manager: BaselineManager;

  beforeAll(async () => {
    await fs.mkdir(TEST_DATA_DIR, { recursive: true });
    const storage = new JsonFileBaselineStorage(TEST_DATA_DIR);
    manager = new BaselineManager(storage);
  });

  afterAll(async () => {
    await fs.rm(TEST_DATA_DIR, { recursive: true, force: true });
  });

  const mockMatrix: EvaluationMatrix = {
    environment: 'test-env',
    evaluatedAt: '2026-01-01T00:00:00.000Z',
    features: ['feature_one', 'feature_two'],
    personas: [
      { identity: 'user_1', name: 'User One', traits: { role: 'customer' } },
      { identity: 'user_2', name: 'User Two', traits: { role: 'staff' } }
    ],
    cells: {
      user_1: {
        feature_one: { name: 'feature_one', enabled: false, value: null, reason: 'DEFAULT' },
        feature_two: { name: 'feature_two', enabled: false, value: null, reason: 'DEFAULT' }
      },
      user_2: {
        feature_one: { name: 'feature_one', enabled: true, value: null, reason: 'TARGETING' },
        feature_two: { name: 'feature_two', enabled: true, value: 'v1', reason: 'TARGETING' }
      }
    }
  };

  it('saves and retrieves a baseline snapshot', async () => {
    const saved = await manager.saveFromMatrix(mockMatrix, { name: 'Initial Baseline' });
    expect(saved.id).toBeDefined();
    expect(saved.name).toBe('Initial Baseline');

    const loaded = await manager.getBaseline(saved.id);
    expect(loaded).toBeDefined();
    expect(loaded?.id).toBe(saved.id);
    expect(loaded?.features).toEqual(['feature_one', 'feature_two']);

    const latest = await manager.getLatestBaseline();
    expect(latest?.id).toBe(saved.id);

    const list = await manager.listBaselines();
    expect(list.length).toBeGreaterThanOrEqual(1);
    expect(list[0].id).toBe(saved.id);
  });

  it('reports zero diffs when compared with identical matrix', async () => {
    const baseline = await manager.saveFromMatrix(mockMatrix);
    const comparison = RegressionComparator.compare(baseline, mockMatrix);

    expect(comparison.hasRegressions).toBe(false);
    expect(comparison.totalDiffs).toBe(0);
    expect(comparison.diffs).toHaveLength(0);
    expect(comparison.affectedPersonas).toHaveLength(0);
    expect(comparison.affectedFeatures).toHaveLength(0);
  });

  it('detects enabled status changes (toggles)', async () => {
    const baseline = await manager.saveFromMatrix(mockMatrix);

    // Mutate: user_1 feature_one unexpectedly becomes true
    const modifiedMatrix: EvaluationMatrix = {
      ...mockMatrix,
      cells: {
        ...mockMatrix.cells,
        user_1: {
          ...mockMatrix.cells.user_1,
          feature_one: {
            name: 'feature_one',
            enabled: true, // TOGGLED ON!
            value: null,
            reason: 'TARGETING'
          }
        }
      }
    };

    const comparison = RegressionComparator.compare(baseline, modifiedMatrix);

    expect(comparison.hasRegressions).toBe(true);
    expect(comparison.totalDiffs).toBe(1);
    expect(comparison.diffs[0].changeType).toBe('enabled_changed');
    expect(comparison.diffs[0].flagName).toBe('feature_one');
    expect(comparison.diffs[0].personaIdentity).toBe('user_1');
    expect(comparison.diffs[0].baselineEnabled).toBe(false);
    expect(comparison.diffs[0].currentEnabled).toBe(true);
    expect(comparison.affectedPersonas).toEqual(['user_1']);
    expect(comparison.affectedFeatures).toEqual(['feature_one']);
  });

  it('detects value changes and added/removed flags', async () => {
    const baseline = await manager.saveFromMatrix(mockMatrix);

    const modifiedMatrix: EvaluationMatrix = {
      ...mockMatrix,
      features: ['feature_two', 'feature_three'], // feature_one removed, feature_three added
      cells: {
        user_1: {
          feature_two: { name: 'feature_two', enabled: false, value: null, reason: 'DEFAULT' },
          feature_three: { name: 'feature_three', enabled: true, value: null, reason: 'NEW' } // added
        },
        user_2: {
          feature_two: { name: 'feature_two', enabled: true, value: 'v2', reason: 'TARGETING' } // value changed v1 -> v2
        }
      }
    };

    const comparison = RegressionComparator.compare(baseline, modifiedMatrix);

    expect(comparison.hasRegressions).toBe(true);
    const types = comparison.diffs.map((d) => d.changeType);
    expect(types).toContain('flag_removed');
    expect(types).toContain('flag_added');
    expect(types).toContain('value_changed');
  });
});
