import fs from 'fs/promises';
import path from 'path';
import {
  ITestRunStorage,
  TestRunRecord,
  TestRunSummary
} from './replay-types.js';

export class JsonFileTestRunStorage implements ITestRunStorage {
  private readonly storageDir: string;

  constructor(baseDir: string = './.flagtripwire-data') {
    this.storageDir = path.resolve(baseDir, 'runs');
  }

  private async ensureDir(): Promise<void> {
    await fs.mkdir(this.storageDir, { recursive: true });
  }

  public async save(run: TestRunRecord): Promise<void> {
    await this.ensureDir();
    const filePath = path.join(this.storageDir, `${run.id}.json`);
    await fs.writeFile(filePath, JSON.stringify(run, null, 2), 'utf-8');
  }

  public async load(id: string): Promise<TestRunRecord | null> {
    const filePath = path.join(this.storageDir, `${id}.json`);
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      return JSON.parse(content) as TestRunRecord;
    } catch {
      return null;
    }
  }

  public async list(): Promise<TestRunSummary[]> {
    await this.ensureDir();
    const entries = await fs.readdir(this.storageDir);
    const summaries: TestRunSummary[] = [];

    for (const file of entries) {
      if (!file.endsWith('.json')) continue;
      const id = file.replace(/\.json$/, '');
      const run = await this.load(id);
      if (run) {
        summaries.push({
          id: run.id,
          source: run.source,
          createdAt: run.createdAt,
          environment: run.environment,
          personaCount: run.personas.length,
          featureCount: run.features.length,
          passedPolicies: run.policyResult?.passedCount ?? 0,
          failedPolicies: run.policyResult?.failedCount ?? 0
        });
      }
    }

    return summaries.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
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
