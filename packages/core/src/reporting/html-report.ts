import { EvaluationMatrix } from '../types.js';
import { PolicySuiteResult, PolicyResult, PolicyViolation } from '../policies/policy-types.js';
import { RegressionComparisonResult, FlagDiff } from '../regression/regression-types.js';

export interface ReportData {
  title: string;
  generatedAt: string;
  environment: string;
  matrix: EvaluationMatrix;
  policyResult: PolicySuiteResult;
  regressionResult?: RegressionComparisonResult | null;
}

export function generateHtmlReport(data: ReportData): string {
  const { title, generatedAt, environment, matrix, policyResult, regressionResult } = data;
  const passedPolicies = policyResult.results.filter((r: PolicyResult) => r.status === 'pass');
  const failedPolicies = policyResult.results.filter((r: PolicyResult) => r.status === 'fail');

  const flagNames = matrix.features;
  const personas = matrix.personas;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} - FlagTripwire Report</title>
  <style>
    :root {
      --bg: #09090e;
      --card-bg: #12121c;
      --border: #1f1f2e;
      --text: #f1f5f9;
      --text-muted: #94a3b8;
      --primary: #7c3aed;
      --success: #10b981;
      --error: #ef4444;
      --warning: #f59e0b;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      line-height: 1.5;
      padding: 32px 20px;
    }
    .container { max-width: 1100px; margin: 0 auto; }
    header {
      border-bottom: 1px solid var(--border);
      padding-bottom: 20px;
      margin-bottom: 28px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    h1 { font-size: 22px; font-weight: 700; color: #fff; }
    .subtitle { font-size: 13px; color: var(--text-muted); margin-top: 4px; }
    .meta-badge {
      display: inline-block;
      background: #181826;
      border: 1px solid var(--border);
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 12px;
      color: #a78bfa;
      font-family: monospace;
    }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 16px;
      margin-bottom: 28px;
    }
    .stat-card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 16px;
    }
    .stat-label { font-size: 11px; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.5px; }
    .stat-value { font-size: 24px; font-weight: 700; margin-top: 6px; }
    .stat-value.ok { color: var(--success); }
    .stat-value.danger { color: var(--error); }
    .stat-value.neutral { color: var(--text); }
    .section {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 24px;
    }
    .section-title {
      font-size: 15px;
      font-weight: 600;
      color: #fff;
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td {
      padding: 10px 12px;
      border-bottom: 1px solid var(--border);
      text-align: left;
    }
    th { color: var(--text-muted); font-size: 11px; text-transform: uppercase; }
    .status-badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
    }
    .status-badge.pass { background: rgba(16, 185, 129, 0.15); color: #34d399; }
    .status-badge.fail { background: rgba(239, 68, 68, 0.15); color: #f87171; }
    .severity-badge {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
    }
    .sev-critical { background: #450a0a; color: #fca5a5; }
    .sev-high { background: #431407; color: #fdba74; }
    .sev-medium { background: #3b2005; color: #fde047; }
    .sev-low { background: #172554; color: #93c5fd; }
    .flag-cell { font-family: monospace; font-size: 12px; }
    .flag-enabled { color: #34d399; font-weight: 600; }
    .flag-disabled { color: #64748b; }
    .violation-box {
      background: rgba(239, 68, 68, 0.08);
      border: 1px solid rgba(239, 68, 68, 0.3);
      border-radius: 6px;
      padding: 12px;
      margin-top: 10px;
      font-size: 12px;
      color: #fca5a5;
    }
    footer {
      text-align: center;
      font-size: 12px;
      color: #64748b;
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid var(--border);
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div>
        <h1>FlagTripwire Security & Regression Report</h1>
        <div class="subtitle">Self-Hosted Flagsmith Feature Flag Safety Verification</div>
      </div>
      <div>
        <span class="meta-badge">Env: ${environment} · ${new Date(generatedAt).toLocaleString()}</span>
      </div>
    </header>

    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">Overall Status</div>
        <div class="stat-value ${failedPolicies.length > 0 ? 'danger' : 'ok'}">
          ${failedPolicies.length > 0 ? 'FAIL' : 'PASS'}
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Policies Checked</div>
        <div class="stat-value neutral">${policyResult.results.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Personas Tested</div>
        <div class="stat-value neutral">${personas.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Flags Monitored</div>
        <div class="stat-value neutral">${flagNames.length}</div>
      </div>
    </div>

    <!-- Policy Section -->
    <div class="section">
      <div class="section-title">
        <span>Policy Safety Rules</span>
        <span style="font-size: 12px; color: var(--text-muted);">
          ${passedPolicies.length} Passed, ${failedPolicies.length} Failed
        </span>
      </div>
      <table>
        <thead>
          <tr>
            <th>Status</th>
            <th>Policy ID</th>
            <th>Name</th>
            <th>Severity</th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          ${policyResult.results
            .map(
              (r: PolicyResult) => `
            <tr>
              <td>
                <span class="status-badge ${r.status === 'pass' ? 'pass' : 'fail'}">
                  ${r.status === 'pass' ? 'PASS' : 'FAIL'}
                </span>
              </td>
              <td style="font-family: monospace; font-weight: 600;">${r.policy.id}</td>
              <td>${r.policy.name}</td>
              <td>
                <span class="severity-badge sev-${r.policy.severity}">${r.policy.severity}</span>
              </td>
              <td>
                ${
                  r.violations.length > 0
                    ? r.violations
                        .map(
                          (v: PolicyViolation) => `
                      <div class="violation-box">
                        <strong>${v.personaName}:</strong> ${v.explanation}
                      </div>`
                        )
                        .join('')
                    : `<span style="color: var(--text-muted); font-size: 12px;">All personas compliant</span>`
                }
              </td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>

    <!-- Flag Matrix Section -->
    <div class="section">
      <div class="section-title">
        <span>Resolved Feature Flag Matrix</span>
        <span style="font-size: 12px; color: var(--text-muted);">Evaluated via Flagsmith transient traits</span>
      </div>
      <table>
        <thead>
          <tr>
            <th>Persona</th>
            ${flagNames.map((f: string) => `<th class="flag-cell">${f}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${personas
            .map(
              (p) => `
            <tr>
              <td>
                <strong>${p.name}</strong><br/>
                <span style="font-size: 11px; color: var(--text-muted); font-family: monospace;">${p.identity}</span>
              </td>
              ${flagNames
                .map((f: string) => {
                  const cell = matrix.cells[p.identity]?.[f];
                  const enabled = cell?.enabled ?? false;
                  return `
                    <td class="flag-cell">
                      <span class="${enabled ? 'flag-enabled' : 'flag-disabled'}">
                        ${enabled ? 'ENABLED' : 'DISABLED'}
                      </span>
                      ${cell?.reason ? `<div style="font-size: 9px; color: #64748b;">${cell.reason}</div>` : ''}
                    </td>`;
                })
                .join('')}
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>

    <!-- Regression Watch Section (if applicable) -->
    ${
      regressionResult
        ? `
    <div class="section">
      <div class="section-title">
        <span>Regression Diff against Baseline: ${regressionResult.baselineId}</span>
        <span class="status-badge ${regressionResult.hasRegressions ? 'fail' : 'pass'}">
          ${regressionResult.hasRegressions ? 'REGRESSION DETECTED' : 'IDENTICAL'}
        </span>
      </div>
      ${
        regressionResult.diffs.length > 0
          ? `
        <table>
          <thead>
            <tr>
              <th>Persona</th>
              <th>Flag</th>
              <th>Change</th>
              <th>Baseline State</th>
              <th>Live State</th>
            </tr>
          </thead>
          <tbody>
            ${regressionResult.diffs
              .map(
                (d: FlagDiff) => `
              <tr>
                <td style="font-family: monospace;">${d.personaName}</td>
                <td style="font-family: monospace; font-weight: 600;">${d.flagName}</td>
                <td><span class="severity-badge sev-high">${d.changeType}</span></td>
                <td>${d.baselineEnabled}</td>
                <td style="font-weight: 600;">${d.currentEnabled}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>`
          : `<p style="font-size: 13px; color: var(--text-muted);">Zero flag differences detected from baseline.</p>`
      }
    </div>`
        : ''
    }

    <footer>
      FlagTripwire — Automated Feature-Flag Safety Toolkit for Self-Hosted Flagsmith
    </footer>
  </div>
</body>
</html>`;
}
