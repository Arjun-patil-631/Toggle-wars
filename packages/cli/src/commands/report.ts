import { testCommand } from './test.js';

export async function reportCommand(options: { format?: 'json' | 'terminal'; baseline?: boolean }): Promise<void> {
  await testCommand({
    json: options.format === 'json',
    baseline: options.baseline
  });
}
