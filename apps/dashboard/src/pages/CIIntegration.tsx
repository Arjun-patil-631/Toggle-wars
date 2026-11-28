import React from 'react';
import { Terminal, Copy, Check } from 'lucide-react';

export const CIIntegration: React.FC = () => {
  const [copiedIndex, setCopiedIndex] = React.useState<number | null>(null);

  const copyCode = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const cliCommands = [
    { title: 'Run Full Test Suite', cmd: 'npx flagtripwire test' },
    { title: 'Run with Regression Comparison', cmd: 'npx flagtripwire test --baseline' },
    { title: 'Save Evaluation Baseline', cmd: 'npx flagtripwire baseline save --name "Release 1.0"' },
    { title: 'Compare Against Baseline', cmd: 'npx flagtripwire baseline compare' },
    { title: 'Machine-Readable JSON Output', cmd: 'npx flagtripwire test --json' }
  ];

  const githubActionsYaml = `name: FlagTripwire CI Gate
on: [push, pull_request]

jobs:
  flagsmith-evaluation-gate:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: 'npm'

      - name: Install Dependencies
        run: npm ci

      - name: Start Self-Hosted Flagsmith
        run: |
          cd infra/flagsmith
          docker compose up -d
          timeout 120 bash -c 'until curl -sf http://localhost:8000/health/liveness/; do sleep 3; done'

      - name: Run FlagTripwire Guard Tests
        run: npx flagtripwire test --baseline
        env:
          FLAGSMITH_API_URL: http://localhost:8000
          FLAGSMITH_ENVIRONMENT_KEY: \${{ secrets.FLAGSMITH_ENVIRONMENT_KEY }}`;

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="pb-4 border-b border-[#1f1f2e]">
        <h1 className="text-xl font-bold text-white flex items-center space-x-2">
          <Terminal className="h-5 w-5 text-violet-400" />
          <span>CI/CD & Headless Integration</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Use the FlagTripwire CLI in pipelines to block PRs when feature flags leak or cause regressions.
        </p>
      </div>

      {/* CLI Quick Reference */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-white">CLI Commands</h2>
        <div className="grid grid-cols-1 gap-2.5">
          {cliCommands.map((item, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-lg bg-[#12121c] border border-[#1f1f2e] flex items-center justify-between"
            >
              <div>
                <span className="text-xs font-medium text-slate-300 block">{item.title}</span>
                <code className="text-xs text-violet-400 font-mono mt-0.5 block">{item.cmd}</code>
              </div>
              <button
                onClick={() => copyCode(item.cmd, idx)}
                className="p-2 text-slate-400 hover:text-white bg-[#181826] hover:bg-[#202033] rounded transition-colors"
                title="Copy command"
              >
                {copiedIndex === idx ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* GitHub Actions Config */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">GitHub Actions Pipeline Workflow</h2>
          <button
            onClick={() => copyCode(githubActionsYaml, 99)}
            className="flex items-center space-x-1.5 px-3 py-1 text-xs bg-[#181826] hover:bg-[#202033] text-slate-300 rounded border border-[#2b2b3f] transition-colors"
          >
            {copiedIndex === 99 ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>Copy Workflow</span>
          </button>
        </div>

        <div className="p-4 rounded-lg bg-[#0b0b12] border border-[#1c1c2b] overflow-x-auto">
          <pre className="text-[11px] font-mono text-slate-300 leading-relaxed">
            {githubActionsYaml}
          </pre>
        </div>
      </div>
    </div>
  );
};
