import fs from 'fs/promises';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import {
  PoliciesFileSchema,
  PolicyDefinition,
  PolicyDefinitionSchema
} from './policy-types.js';

export class PolicyParser {
  public static parse(yamlContent: string): PolicyDefinition[] {
    const raw = parseYaml(yamlContent);
    const validated = PoliciesFileSchema.parse(raw);
    return validated.policies;
  }

  public static async loadFromFile(filePath: string): Promise<PolicyDefinition[]> {
    const content = await fs.readFile(filePath, 'utf-8');
    return PolicyParser.parse(content);
  }

  public static toYaml(policies: PolicyDefinition[]): string {
    const obj = {
      policies: policies.map((p) => PolicyDefinitionSchema.parse(p))
    };
    return stringifyYaml(obj);
  }

  public static async saveToFile(filePath: string, policies: PolicyDefinition[]): Promise<void> {
    const yaml = PolicyParser.toYaml(policies);
    await fs.writeFile(filePath, yaml, 'utf-8');
  }
}
