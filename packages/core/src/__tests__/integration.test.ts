import { config } from 'dotenv';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { FlagsmithCliAdapter } from '../adapter/flagsmith-adapter.js';
import { EvaluationEngine } from '../evaluator/evaluation-engine.js';
import { PersonaManager } from '../personas/persona-manager.js';

// Load local .env for integration testing
config({ path: path.resolve(process.cwd(), '.env') });

const runIntegration = process.env.FLAGSMITH_INTEGRATION === 'true';
const apiUrl = process.env.FLAGSMITH_API_URL || 'http://localhost:8000';
const environmentKey = process.env.FLAGSMITH_ENVIRONMENT_KEY || '';

describe.skipIf(!runIntegration)('Flagsmith Live Integration Test', () => {
  it('connects to live self-hosted Flagsmith CLI and evaluates real personas', async () => {
    const adapter = new FlagsmithCliAdapter({
      apiUrl,
      environmentKey
    });

    const isHealthy = await adapter.checkHealth();
    expect(isHealthy).toBe(true);

    const engine = new EvaluationEngine(adapter);
    const personaManager = await PersonaManager.loadFromYamlFile(
      path.resolve(process.cwd(), 'scenarios', 'personas.yml')
    );

    const personas = personaManager.getAll();
    expect(personas.length).toBeGreaterThanOrEqual(3);

    // Evaluate all 5 personas against live Flagsmith
    const matrix = await engine.buildMatrix(personas);

    expect(matrix.features).toContain('new_checkout');
    expect(matrix.features).toContain('ai_recommendations');
    expect(matrix.features).toContain('staff_refunds');

    // 1. Free customer: all flags should be OFF
    const freeFlags = matrix.cells['free_customer'];
    expect(freeFlags['new_checkout'].enabled).toBe(false);
    expect(freeFlags['ai_recommendations'].enabled).toBe(false);
    expect(freeFlags['staff_refunds'].enabled).toBe(false);

    // 2. Premium customer: new_checkout and ai_recommendations should be ON, staff_refunds OFF
    const premiumFlags = matrix.cells['premium_customer'];
    expect(premiumFlags['new_checkout'].enabled).toBe(true);
    expect(premiumFlags['ai_recommendations'].enabled).toBe(true);
    expect(premiumFlags['staff_refunds'].enabled).toBe(false);

    // 3. Staff member: staff_refunds and new_checkout should be ON, ai_recommendations OFF
    const staffFlags = matrix.cells['staff_member'];
    expect(staffFlags['new_checkout'].enabled).toBe(true);
    expect(staffFlags['staff_refunds'].enabled).toBe(true);
    expect(staffFlags['ai_recommendations'].enabled).toBe(false);
  }, 45000); // 45s timeout for live evaluation
});
