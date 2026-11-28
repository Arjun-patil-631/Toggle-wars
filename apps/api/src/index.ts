import cors from 'cors';
import { config as loadDotenv } from 'dotenv';
import express, { Request, Response } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';

import {
  BaselineManager,
  EvaluationEngine,
  EvaluationMatrix,
  FlagsmithCliAdapter,
  JsonFileBaselineStorage,
  Persona,
  PersonaManager,
  PersonaSchema,
  PolicyEngine,
  PolicyParser,
  PolicySuiteResult,
  RegressionComparator
} from '@flagtripwire/core';

// Load .env
loadDotenv({ path: path.resolve(process.cwd(), '.env') });

const port = process.env.API_PORT ? parseInt(process.env.API_PORT, 10) : 4000;
const apiUrl = process.env.FLAGSMITH_API_URL || 'http://localhost:8000';
const environmentKey = process.env.FLAGSMITH_ENVIRONMENT_KEY || '';
const personasPath = path.resolve(process.cwd(), 'scenarios', 'personas.yml');
const policiesPath = path.resolve(process.cwd(), 'scenarios', 'policies.yml');
const dataDir = path.resolve(process.cwd(), process.env.DATA_DIR || '.flagtripwire-data');

// Core services
const adapter = new FlagsmithCliAdapter({ apiUrl, environmentKey });
const evalEngine = new EvaluationEngine(adapter);
const baselineStorage = new JsonFileBaselineStorage(dataDir);
const baselineManager = new BaselineManager(baselineStorage);

// State caches
let cachedMatrix: EvaluationMatrix | null = null;
let cachedPolicyResult: PolicySuiteResult | null = null;

const app = express();
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Helper to load persona manager
async function getPersonaManager(): Promise<PersonaManager> {
  return PersonaManager.loadFromYamlFile(personasPath);
}

// Helper to load policies
async function getPolicies() {
  return PolicyParser.loadFromFile(policiesPath);
}

// 1. Health
app.get('/api/health', async (_req: Request, res: Response) => {
  try {
    const flagsmithHealthy = await adapter.checkHealth();
    res.json({
      status: 'ok',
      flagsmith: {
        healthy: flagsmithHealthy,
        apiUrl
      },
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ status: 'error', message: (err as Error).message });
  }
});

// 2. Personas (CRUD)
app.get('/api/personas', async (_req: Request, res: Response) => {
  try {
    const pm = await getPersonaManager();
    res.json({ personas: pm.getAll() });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/api/personas', async (req: Request, res: Response) => {
  try {
    const validated = PersonaSchema.parse(req.body);
    const pm = await getPersonaManager();
    pm.add(validated);
    await pm.saveToYamlFile(personasPath);
    res.status(201).json({ persona: validated });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.put('/api/personas/:id', async (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const pm = await getPersonaManager();
    const updated = pm.update(id, req.body);
    await pm.saveToYamlFile(personasPath);
    res.json({ persona: updated });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.delete('/api/personas/:id', async (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const pm = await getPersonaManager();
    const success = pm.delete(id);
    if (!success) {
      res.status(404).json({ error: `Persona "${id}" not found` });
      return;
    }
    await pm.saveToYamlFile(personasPath);
    res.json({ success: true, deleted: id });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// 3. Evaluations & Matrix
app.post('/api/evaluate', async (_req: Request, res: Response) => {
  try {
    const pm = await getPersonaManager();
    const policies = await getPolicies();
    const personas = pm.getAll();

    const evaluations = await evalEngine.evaluatePersonas(personas);
    const matrix = EvaluationEngine.constructMatrix(personas, evaluations);

    const policyEngine = new PolicyEngine(policies);
    const policyResult = policyEngine.evaluate(evaluations);

    cachedMatrix = matrix;
    cachedPolicyResult = policyResult;

    res.json({
      matrix,
      policyResult,
      evaluatedAt: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.get('/api/matrix', async (_req: Request, res: Response) => {
  try {
    if (!cachedMatrix) {
      const pm = await getPersonaManager();
      const personas = pm.getAll();
      const evaluations = await evalEngine.evaluatePersonas(personas);
      cachedMatrix = EvaluationEngine.constructMatrix(personas, evaluations);
    }
    res.json({ matrix: cachedMatrix });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// 4. Policies
app.get('/api/policies', async (_req: Request, res: Response) => {
  try {
    const policies = await getPolicies();
    res.json({
      policies,
      latestResult: cachedPolicyResult
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// 5. Baselines
app.get('/api/baselines', async (_req: Request, res: Response) => {
  try {
    const baselines = await baselineManager.listBaselines();
    res.json({ baselines });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/api/baselines', async (req: Request, res: Response) => {
  try {
    if (!cachedMatrix) {
      const pm = await getPersonaManager();
      const evaluations = await evalEngine.evaluatePersonas(pm.getAll());
      cachedMatrix = EvaluationEngine.constructMatrix(pm.getAll(), evaluations);
    }

    const name = (req.body?.name as string) || 'Dashboard Snapshot';
    const snapshot = await baselineManager.saveFromMatrix(cachedMatrix, {
      name,
      policyResult: cachedPolicyResult ?? undefined
    });
    res.status(201).json({ baseline: snapshot });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/api/baselines/compare', async (req: Request, res: Response) => {
  try {
    const baselineId = req.body?.baselineId as string | undefined;
    const baseline = baselineId
      ? await baselineManager.getBaseline(baselineId)
      : await baselineManager.getLatestBaseline();

    if (!baseline) {
      res.status(404).json({ error: 'No baseline found to compare against.' });
      return;
    }

    if (!cachedMatrix) {
      const pm = await getPersonaManager();
      const evaluations = await evalEngine.evaluatePersonas(pm.getAll());
      cachedMatrix = EvaluationEngine.constructMatrix(pm.getAll(), evaluations);
    }

    const comparison = RegressionComparator.compare(baseline, cachedMatrix, cachedPolicyResult ?? undefined);
    res.json({ comparison });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// 6. Stats & Overview
app.get('/api/stats', async (_req: Request, res: Response) => {
  try {
    const flagsmithHealthy = await adapter.checkHealth();
    const pm = await getPersonaManager();
    const personas = pm.getAll();
    const policies = await getPolicies();
    const baselines = await baselineManager.listBaselines();

    const totalPersonas = personas.length;
    const totalPolicies = policies.length;
    const totalFlags = cachedMatrix ? cachedMatrix.features.length : 0;
    const totalBaselines = baselines.length;

    const passedCount = cachedPolicyResult ? cachedPolicyResult.passedCount : totalPolicies;
    const failedCount = cachedPolicyResult ? cachedPolicyResult.failedCount : 0;
    const passRate = totalPolicies > 0 ? Math.round((passedCount / totalPolicies) * 100) : 100;

    res.json({
      flagsmith: {
        healthy: flagsmithHealthy,
        apiUrl
      },
      stats: {
        totalFlags,
        totalPersonas,
        totalPolicies,
        passedPolicies: passedCount,
        failedPolicies: failedCount,
        passRate,
        totalBaselines,
        criticalViolations: cachedPolicyResult?.criticalViolationsCount ?? 0,
        highViolations: cachedPolicyResult?.highViolationsCount ?? 0
      },
      latestViolations: cachedPolicyResult?.allViolations ?? [],
      lastEvaluatedAt: cachedMatrix?.evaluatedAt ?? null
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.listen(port, () => {
  console.log(`[flagtripwire-api] listening on http://localhost:${port}`);
});
