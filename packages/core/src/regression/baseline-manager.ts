import { EvaluationMatrix } from '../types.js';
import { PolicySuiteResult } from '../policies/policy-types.js';
import { JsonFileBaselineStorage } from './baseline-storage.js';
import {
  BaselineSnapshot,
  BaselineSummary,
  IBaselineStorage
} from './regression-types.js';

export class BaselineManager {
  private readonly storage: IBaselineStorage;

  constructor(storage?: IBaselineStorage) {
    this.storage = storage ?? new JsonFileBaselineStorage();
  }

  public static generateBaselineId(): string {
    const now = new Date();
    const dateStr = now.toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
    const rand = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `baseline-${dateStr}-${rand}`;
  }

  public async saveFromMatrix(
    matrix: EvaluationMatrix,
    options?: {
      name?: string;
      policyResult?: PolicySuiteResult;
      metadata?: Record<string, unknown>;
    }
  ): Promise<BaselineSnapshot> {
    const snapshot: BaselineSnapshot = {
      id: BaselineManager.generateBaselineId(),
      name: options?.name,
      createdAt: new Date().toISOString(),
      environment: matrix.environment,
      personas: matrix.personas,
      features: matrix.features,
      cells: matrix.cells,
      policyResult: options?.policyResult,
      metadata: options?.metadata
    };

    await this.storage.save(snapshot);
    return snapshot;
  }

  public async getBaseline(id: string): Promise<BaselineSnapshot | null> {
    return this.storage.load(id);
  }

  public async getLatestBaseline(): Promise<BaselineSnapshot | null> {
    return this.storage.getLatest();
  }

  public async listBaselines(): Promise<BaselineSummary[]> {
    return this.storage.list();
  }

  public async deleteBaseline(id: string): Promise<boolean> {
    return this.storage.delete(id);
  }
}
