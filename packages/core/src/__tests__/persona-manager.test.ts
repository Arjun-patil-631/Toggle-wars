import { describe, expect, it } from 'vitest';
import { PersonaManager } from '../personas/persona-manager.js';

describe('PersonaManager', () => {
  it('adds and retrieves personas correctly', () => {
    const manager = new PersonaManager();
    manager.add({
      identity: 'user-1',
      name: 'Alice',
      traits: { plan: 'free', beta: false }
    });

    const persona = manager.get('user-1');
    expect(persona).toBeDefined();
    expect(persona?.name).toBe('Alice');
    expect(persona?.traits.plan).toBe('free');
  });

  it('rejects duplicate persona identities', () => {
    const manager = new PersonaManager();
    manager.add({ identity: 'dup-1', name: 'Original', traits: {} });

    expect(() => {
      manager.add({ identity: 'dup-1', name: 'Duplicate', traits: {} });
    }).toThrow('already exists');
  });

  it('updates an existing persona without changing identity', () => {
    const manager = new PersonaManager();
    manager.add({ identity: 'edit-1', name: 'Before', traits: { plan: 'free' } });

    const updated = manager.update('edit-1', {
      name: 'After',
      traits: { plan: 'premium' }
    });

    expect(updated.name).toBe('After');
    expect(updated.traits.plan).toBe('premium');
    expect(manager.get('edit-1')?.name).toBe('After');
  });

  it('deletes a persona', () => {
    const manager = new PersonaManager();
    manager.add({ identity: 'del-1', name: 'Delete Me', traits: {} });
    expect(manager.delete('del-1')).toBe(true);
    expect(manager.get('del-1')).toBeUndefined();
  });

  it('parses YAML content correctly', () => {
    const yaml = `
personas:
  - identity: qa-tester
    name: QA Tester
    traits:
      role: tester
      score: 42
      active: true
    group: qa
`;
    const manager = PersonaManager.parseYaml(yaml);
    const persona = manager.get('qa-tester');

    expect(persona).toBeDefined();
    expect(persona?.name).toBe('QA Tester');
    expect(persona?.traits.role).toBe('tester');
    expect(persona?.traits.score).toBe(42);
    expect(persona?.traits.active).toBe(true);
    expect(persona?.group).toBe('qa');
  });

  it('serializes personas back to valid YAML', () => {
    const manager = new PersonaManager();
    manager.add({
      identity: 'export-1',
      name: 'Exporter',
      traits: { country: 'CA' }
    });

    const yaml = manager.toYaml();
    expect(yaml).toContain('identity: export-1');
    expect(yaml).toContain('country: CA');

    const reloaded = PersonaManager.parseYaml(yaml);
    expect(reloaded.get('export-1')).toBeDefined();
  });
});
