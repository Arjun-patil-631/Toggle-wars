import fs from 'fs/promises';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import { Persona, PersonasFileSchema, PersonaSchema } from '../types.js';

export class PersonaManager {
  private personas: Map<string, Persona> = new Map();

  constructor(initialPersonas?: Persona[]) {
    if (initialPersonas) {
      for (const p of initialPersonas) {
        this.add(p);
      }
    }
  }

  public add(persona: Persona): void {
    const validated = PersonaSchema.parse(persona);
    if (this.personas.has(validated.identity)) {
      throw new Error(`Persona with identity "${validated.identity}" already exists.`);
    }
    this.personas.set(validated.identity, validated);
  }

  public update(identity: string, updates: Partial<Omit<Persona, 'identity'>>): Persona {
    const existing = this.personas.get(identity);
    if (!existing) {
      throw new Error(`Persona "${identity}" not found.`);
    }
    const updated = PersonaSchema.parse({
      ...existing,
      ...updates,
      identity // identity cannot be changed via update
    });
    this.personas.set(identity, updated);
    return updated;
  }

  public delete(identity: string): boolean {
    return this.personas.delete(identity);
  }

  public get(identity: string): Persona | undefined {
    return this.personas.get(identity);
  }

  public getAll(): Persona[] {
    return Array.from(this.personas.values());
  }

  public getByGroup(group: string): Persona[] {
    return this.getAll().filter((p) => p.group === group);
  }

  public static async loadFromYamlFile(filePath: string): Promise<PersonaManager> {
    const content = await fs.readFile(filePath, 'utf-8');
    return PersonaManager.parseYaml(content);
  }

  public static parseYaml(yamlContent: string): PersonaManager {
    const parsed = parseYaml(yamlContent);
    const validated = PersonasFileSchema.parse(parsed);
    const manager = new PersonaManager();
    for (const persona of validated.personas) {
      manager.add(persona);
    }
    return manager;
  }

  public toYaml(): string {
    const obj = {
      personas: this.getAll()
    };
    return stringifyYaml(obj);
  }

  public async saveToYamlFile(filePath: string): Promise<void> {
    await fs.writeFile(filePath, this.toYaml(), 'utf-8');
  }
}
