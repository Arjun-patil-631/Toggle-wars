import { z } from 'zod';

export const TraitValueSchema = z.union([
  z.string(),
  z.number(),
  z.boolean()
]);
export type TraitValue = z.infer<typeof TraitValueSchema>;

export const PersonaSchema = z.object({
  identity: z.string().min(1, 'Identity is required'),
  name: z.string().min(1, 'Name is required'),
  traits: z.record(TraitValueSchema).default({}),
  group: z.string().optional(),
  environment: z.string().optional()
});
export type Persona = z.infer<typeof PersonaSchema>;

export const PersonasFileSchema = z.object({
  personas: z.array(PersonaSchema)
});
export type PersonasFile = z.infer<typeof PersonasFileSchema>;

export const FlagsmithCliFlagSchema = z.object({
  name: z.string(),
  enabled: z.boolean(),
  value: z.union([z.string(), z.number(), z.boolean(), z.null()]).default(null),
  reason: z.string().default('UNKNOWN')
});
export type FlagsmithCliFlag = z.infer<typeof FlagsmithCliFlagSchema>;

export const FlagsmithCliResponseSchema = z.object({
  $schema: z.string().optional(),
  flags: z.record(FlagsmithCliFlagSchema).default({})
});
export type FlagsmithCliResponse = z.infer<typeof FlagsmithCliResponseSchema>;

export interface NormalizedFlag {
  name: string;
  enabled: boolean;
  value: string | number | boolean | null;
  reason: string;
}

export interface PersonaEvaluation {
  persona: Persona;
  flags: Record<string, NormalizedFlag>;
  evaluatedAt: string;
  environment: string;
  durationMs: number;
  raw?: unknown;
}

export interface EvaluationMatrix {
  environment: string;
  evaluatedAt: string;
  features: string[];
  personas: Persona[];
  // Map of persona.identity -> feature.name -> NormalizedFlag
  cells: Record<string, Record<string, NormalizedFlag>>;
}

export interface AdapterConfig {
  cliBinaryPath?: string;
  apiUrl: string;
  environmentKey: string;
  timeoutMs?: number;
}
