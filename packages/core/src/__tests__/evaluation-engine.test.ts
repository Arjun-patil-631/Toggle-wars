import { describe, expect, it } from 'vitest';
import { EvaluationEngine } from '../evaluator/evaluation-engine.js';
import { Persona, PersonaEvaluation } from '../types.js';

describe('EvaluationEngine', () => {
  it('constructs matrix from evaluations correctly', () => {
    const personas: Persona[] = [
      { identity: 'free-user', name: 'Free User', traits: {} },
      { identity: 'pro-user', name: 'Pro User', traits: {} }
    ];

    const evaluations: PersonaEvaluation[] = [
      {
        persona: personas[0],
        evaluatedAt: '2026-01-01T00:00:00.000Z',
        environment: 'dev',
        durationMs: 15,
        flags: {
          flag_a: { name: 'flag_a', enabled: false, value: null, reason: 'DEFAULT' },
          flag_b: { name: 'flag_b', enabled: false, value: null, reason: 'DEFAULT' }
        }
      },
      {
        persona: personas[1],
        evaluatedAt: '2026-01-01T00:00:00.000Z',
        environment: 'dev',
        durationMs: 12,
        flags: {
          flag_a: { name: 'flag_a', enabled: true, value: null, reason: 'TARGETING_MATCH' },
          flag_b: { name: 'flag_b', enabled: false, value: null, reason: 'DEFAULT' }
        }
      }
    ];

    const matrix = EvaluationEngine.constructMatrix(personas, evaluations);

    expect(matrix.features).toEqual(['flag_a', 'flag_b']);
    expect(matrix.personas).toHaveLength(2);
    expect(matrix.cells['free-user']['flag_a'].enabled).toBe(false);
    expect(matrix.cells['pro-user']['flag_a'].enabled).toBe(true);
    expect(matrix.cells['pro-user']['flag_b'].enabled).toBe(false);
  });
});
