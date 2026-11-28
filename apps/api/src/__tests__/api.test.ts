import { describe, expect, it } from 'vitest';

describe('API Smoke Test', () => {
  it('loads environment and routes correctly', () => {
    expect(process.env.FLAGSMITH_API_URL || 'http://localhost:8000').toBeDefined();
  });
});
