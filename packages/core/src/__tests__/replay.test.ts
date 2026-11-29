import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { IFlagEvaluator } from '../adapter/adapter.interface.js';
import { EvaluationEngine } from '../evaluator/evaluation-engine.js';
import { ReplayEngine } from '../replay/replay-engine.js';
import { JsonFileTestRunStorage } from '../replay/run-storage.js';
import { Persona, PersonaEvaluation } from '../types.js';

const tmpDirs: string[] = [];

async function makeTempDir(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'flagtripwire-replay-'));
  tmpDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tmpDirs.length > 0) {
    const dir = tmpDirs.pop()!;
    await fs.rm(dir, { recursive: true, force: true });
  }
});

describe('ReplayEngine & JsonFileTestRunStorage', () => {
  it('saves a test run and replays its exact persona inputs against updated evaluator', async () => {
    const dir = await makeTempDir();
    const storage = new JsonFileTestRunStorage(dir);
    const replayEngine = new ReplayEngine(storage);

    const personas: Persona[] = [
      {
        identity: 'free_customer',
        name: 'Free Customer',
        traits: { plan: 'free', role: 'customer', beta: false },
        group: 'customers'
      }
    ];

    const originalEvals: PersonaEvaluation[] = [
      {
        persona: personas[0],
        flags: {
          staff_refunds: { name: 'staff_refunds', enabled: false, value: null, reason: 'DEFAULT' },
          new_checkout: { name: 'new_checkout', enabled: false, value: null, reason: 'DEFAULT' }
        },
        evaluatedAt: '2026-11-29T10:00:00.000Z',
        environment: 'http://localhost:8000',
        durationMs: 25
      }
    ];

    const originalMatrix = EvaluationEngine.constructMatrix(personas, originalEvals);
    const saved = await replayEngine.saveRun(originalMatrix, { source: 'cli' });

    const runs = await replayEngine.listRuns();
    expect(runs).toHaveLength(1);
    expect(runs[0].id).toBe(saved.id);
    expect(runs[0].personaCount).toBe(1);

    // Mock evaluator representing the CURRENT Flagsmith environment where staff_refunds leaked!
    const currentEvaluator: IFlagEvaluator = {
      checkHealth: async () => true,
      evaluatePersona: async (p) => ({
        persona: p,
        flags: {
          staff_refunds: { name: 'staff_refunds', enabled: true, value: null, reason: 'DEFAULT' },
          new_checkout: { name: 'new_checkout', enabled: false, value: null, reason: 'DEFAULT' }
        },
        evaluatedAt: '2026-11-29T11:00:00.000Z',
        environment: 'http://localhost:8000',
        durationMs: 20
      }),
      evaluatePersonas: async (ps) =>
        Promise.all(
          ps.map(async (p) => ({
            persona: p,
            flags: {
              staff_refunds: { name: 'staff_refunds', enabled: true, value: null, reason: 'DEFAULT' },
              new_checkout: { name: 'new_checkout', enabled: false, value: null, reason: 'DEFAULT' }
            },
            evaluatedAt: '2026-11-29T11:00:00.000Z',
            environment: 'http://localhost:8000',
            durationMs: 20
          }))
        )
    };

    const comparison = await replayEngine.replayRun(saved.id, currentEvaluator);
    expect(comparison.replayMode).toBe('input_replay');
    expect(comparison.hasChanges).toBe(true);
    expect(comparison.totalChanges).toBe(1);
    expect(comparison.changes[0]).toMatchObject({
      personaIdentity: 'free_customer',
      flagName: 'staff_refunds',
      changeType: 'enabled_changed',
      originalEnabled: false,
      currentEnabled: true
    });
  });
});
