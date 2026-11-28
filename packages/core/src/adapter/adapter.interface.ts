import { Persona, PersonaEvaluation } from '../types.js';

export interface IFlagEvaluator {
  evaluatePersona(persona: Persona): Promise<PersonaEvaluation>;
  evaluatePersonas(personas: Persona[]): Promise<PersonaEvaluation[]>;
  checkHealth(): Promise<boolean>;
}
