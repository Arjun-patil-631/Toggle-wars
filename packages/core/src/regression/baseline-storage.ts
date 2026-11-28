import fs from 'fs/promises';
import path from 'path';
import {
  BaselineSnapshot,
  BaselineSummary,
  IBaselineStorage
} from './regression-types.js';

export class JsonFileBaselineStorage implements IBaselineStorage {
  private readonly storageDir: string;

  constructor(baseDir: string = './.flagtripwire-data') {
    this.storageDir = path.resolve(baseDir, 'baselines');
  }

  private async ensureDir(): Promise<void> {
    await fs.mkdir(this.storageDir, { recursive: true });
  }

  public async save(snapshot: BaselineSnapshot): Promise<void> {
    await this.ensureDir();
    const filePath = path.join(this.storageDir, `${snapshot.id}.json`);
    await fs.writeFile(filePath, JSON.stringify(snapshot, null, 2), 'utf-8');
  }

  public async load(id: string): Promise<BaselineSnapshot | null> {
    const filePath = path.join(this.storageDir, `${id}.json`);
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      return JSON.parse(content) as BaselineSnapshot;
    } catch {
      return null;
    }
  }

  public async list(): Promise<BaselineSummary[]> {
    await this.ensureDir();
    const entries = await fs.readdir(this.storageDir);
    const summaries: BaselineSummary[] = [];

    for (const file of entries) {
      if (!file.endsWith('.json')) continue;
      const id = file.replace(/\.json$/, '');
      const snapshot = await this.load(id);
      if (snapshot) {
        summaries.push({
          id: snapshot.id,
          name: snapshot.name,
          createdAt: snapshot.createdAt,
          environment: snapshot.environment,
          personaCount: snapshot.personas.length,
          featureCount: snapshot.features.length,
          policyViolationsCount: snapshot.policyResult?.allViolations.length ?? 0
        });
      }
    }

    // Sort descending by creation date (newest first)
    return summaries.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public async getLatest(): Promise<BaselineSnapshot | null> {
    const list = await this.list();
    if (list.length === 0) {
      return null;
    }
    return this.load(list[0].id);
  }

  public async delete(id: string): Promise<boolean> {
    const filePath = path.join(this.storageDir, `${id}.json`);
    try {
      await fs.unlink(filePath);
      return true;
    } catch {
      return false;
    }
  }
}
