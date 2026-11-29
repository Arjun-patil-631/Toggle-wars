import spawn from 'cross-spawn';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { IFlagEvaluator } from './adapter.interface.js';
import {
  AdapterConfig,
  FlagsmithCliResponseSchema,
  NormalizedFlag,
  Persona,
  PersonaEvaluation
} from '../types.js';

export class FlagsmithCliAdapter implements IFlagEvaluator {
  private readonly config: AdapterConfig;
  private readonly cliPath: string;

  constructor(config: AdapterConfig) {
    this.config = {
      timeoutMs: 30000,
      ...config
    };
    this.cliPath = this.resolveCliBinary(config.cliBinaryPath);
  }

  private resolveCliBinary(customPath?: string): string {
    if (customPath) {
      return customPath;
    }
    // Check ~/.local/bin first
    const userHome = os.homedir();
    const defaultLocalBin = path.join(userHome, '.local', 'bin', process.platform === 'win32' ? 'flagsmith.exe' : 'flagsmith');
    if (fs.existsSync(defaultLocalBin)) {
      return defaultLocalBin;
    }
    // Fall back to resolving binary from PATH
    return process.platform === 'win32' ? 'flagsmith.exe' : 'flagsmith';
  }

  public async checkHealth(): Promise<boolean> {
    try {
      const cliResult = await this.executeCli(['--version']);
      if (cliResult.exitCode !== 0) {
        return false;
      }

      const baseUrl = this.config.apiUrl.replace(/\/+$/, '');
      const livenessRes = await fetch(`${baseUrl}/health/liveness/`, {
        signal: AbortSignal.timeout(5000)
      });
      if (!livenessRes.ok) {
        return false;
      }

      if (this.config.environmentKey) {
        const flagsRes = await fetch(`${baseUrl}/api/v1/flags/`, {
          headers: {
            'x-environment-key': this.config.environmentKey
          },
          signal: AbortSignal.timeout(5000)
        });
        if (!flagsRes.ok) {
          return false;
        }
      }

      return true;
    } catch {
      return false;
    }
  }

  private getEnvKeyVarName(apiUrl: string): string {
    try {
      const url = new URL(apiUrl);
      const host = url.hostname.replace(/[^a-zA-Z0-9]/g, '_');
      const port = url.port || (url.protocol === 'https:' ? '443' : '80');
      return `FLAGSMITH_ENVIRONMENT_KEY_${host}_${port}`;
    } catch {
      return 'FLAGSMITH_ENVIRONMENT_KEY_localhost_8000';
    }
  }

  public async evaluatePersona(persona: Persona): Promise<PersonaEvaluation> {
    const startTime = Date.now();
    const isServerKey = this.config.environmentKey.startsWith('ser.');
    const args: string[] = [
      'evaluate',
      '--api-url',
      this.config.apiUrl
    ];

    // Client-side keys are passed via -e flag
    if (!isServerKey) {
      args.push('-e', this.config.environmentKey);
    }

    args.push('--identity', persona.identity);

    // Append transient traits (no --persist)
    for (const [key, val] of Object.entries(persona.traits)) {
      args.push('--trait', `${key}=${String(val)}`);
    }

    args.push('--json');

    const result = await this.executeCli(args);

    if (result.exitCode !== 0) {
      throw new Error(
        `Flagsmith CLI evaluation failed for identity "${persona.identity}" (exit code ${result.exitCode}): ${result.stderr || result.stdout}`
      );
    }

    const durationMs = Date.now() - startTime;
    const parsed = this.parseResponse(result.stdout);

    const flags: Record<string, NormalizedFlag> = {};
    for (const [name, flag] of Object.entries(parsed.flags)) {
      flags[name] = {
        name: flag.name,
        enabled: flag.enabled,
        value: flag.value,
        reason: flag.reason
      };
    }

    return {
      persona,
      flags,
      evaluatedAt: new Date().toISOString(),
      environment: this.config.apiUrl,
      durationMs,
      raw: parsed
    };
  }

  public async evaluatePersonas(personas: Persona[]): Promise<PersonaEvaluation[]> {
    // Evaluate all personas in parallel for speed
    return Promise.all(personas.map((p) => this.evaluatePersona(p)));
  }

  private parseResponse(stdout: string): { flags: Record<string, { name: string; enabled: boolean; value: string | number | boolean | null; reason: string }> } {
    let jsonText = stdout.trim();
    
    // In case there is prefix output before JSON, find the first '{' and last '}'
    const firstBrace = jsonText.indexOf('{');
    const lastBrace = jsonText.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      jsonText = jsonText.substring(firstBrace, lastBrace + 1);
    }

    let parsedRaw: unknown;
    try {
      parsedRaw = JSON.parse(jsonText);
    } catch (err) {
      throw new Error(`Failed to parse Flagsmith CLI JSON output: ${(err as Error).message}\nRaw output: ${stdout}`);
    }

    const validation = FlagsmithCliResponseSchema.safeParse(parsedRaw);
    if (!validation.success) {
      throw new Error(`Invalid Flagsmith CLI evaluation schema: ${validation.error.message}`);
    }

    return validation.data;
  }

  private executeCli(args: string[]): Promise<{ exitCode: number; stdout: string; stderr: string }> {
    return new Promise((resolve, reject) => {
      let stdout = '';
      let stderr = '';

      // Prepare child environment with resolved API URL and environment key.
      // Strip any Admin API keys (FLAGSMITH_API_KEY_*) so SDK evaluations never receive admin credentials.
      const sanitizedEnv: NodeJS.ProcessEnv = {};
      for (const [k, v] of Object.entries(process.env)) {
        if (!/^FLAGSMITH_API_KEY_/i.test(k)) {
          sanitizedEnv[k] = v;
        }
      }

      const childEnv: NodeJS.ProcessEnv = {
        ...sanitizedEnv,
        FLAGSMITH_API_URL: this.config.apiUrl
      };

      if (this.config.environmentKey.startsWith('ser.')) {
        const varName = this.getEnvKeyVarName(this.config.apiUrl);
        childEnv[varName] = this.config.environmentKey;
      } else {
        childEnv.FLAGSMITH_ENVIRONMENT = this.config.environmentKey;
      }

      const child = spawn(this.cliPath, args, {
        env: childEnv,
        timeout: this.config.timeoutMs
      });

      child.stdout?.on('data', (data) => {
        stdout += data.toString();
      });

      child.stderr?.on('data', (data) => {
        stderr += data.toString();
      });

      child.on('error', (err) => {
        reject(new Error(`Failed to spawn Flagsmith CLI at "${this.cliPath}": ${err.message}`));
      });

      child.on('close', (code) => {
        resolve({
          exitCode: code ?? 1,
          stdout,
          stderr
        });
      });
    });
  }
}
