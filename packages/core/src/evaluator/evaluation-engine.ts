import { IFlagEvaluator } from '../adapter/adapter.interface.js';
import { EvaluationMatrix, NormalizedFlag, Persona, PersonaEvaluation } from '../types.js';

export class EvaluationEngine {
  constructor(private readonly evaluator: IFlagEvaluator) {}

  public async evaluatePersona(persona: Persona): Promise<PersonaEvaluation> {
    return this.evaluator.evaluatePersona(persona);
  }

  public async evaluatePersonas(personas: Persona[]): Promise<PersonaEvaluation[]> {
    return this.evaluator.evaluatePersonas(personas);
  }

  /**
   * Evaluates all provided personas and builds a structured evaluation matrix
   * suitable for displaying features x personas.
   */
  public async buildMatrix(personas: Persona[]): Promise<EvaluationMatrix> {
    const evaluations = await this.evaluatePersonas(personas);
    return EvaluationEngine.constructMatrix(personas, evaluations);
  }

  public static constructMatrix(
    personas: Persona[],
    evaluations: PersonaEvaluation[]
  ): EvaluationMatrix {
    const featureSet = new Set<string>();
    const cells: Record<string, Record<string, NormalizedFlag>> = {};

    for (const evaluation of evaluations) {
      const identity = evaluation.persona.identity;
      cells[identity] = {};

      for (const [flagName, flag] of Object.entries(evaluation.flags)) {
        featureSet.add(flagName);
        cells[identity][flagName] = flag;
      }
    }

    const features = Array.from(featureSet).sort();
    const env = evaluations[0]?.environment ?? 'unknown';
    const timestamp = evaluations[0]?.evaluatedAt ?? new Date().toISOString();

    return {
      environment: env,
      evaluatedAt: timestamp,
      features,
      personas,
      cells
    };
  }
}
