# FlagTripwire

> **Test. Detect. Replay.**  
> *Automated feature-flag testing and regression-protection toolkit for self-hosted Flagsmith.*  
> **Toggle Wars 2026 — Track 03 Submission**

[![CI](https://github.com/flagtripwire/flagtripwire/actions/workflows/flagtripwire-ci.yml/badge.svg)](https://github.com/flagtripwire/flagtripwire/actions)
[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Flagsmith CLI](https://img.shields.io/badge/Flagsmith_CLI-v2+-blueviolet.svg)](https://github.com/Flagsmith/flagsmith-cli)
[![Node.js](https://img.shields.io/badge/Node.js-v24+-green.svg)](https://nodejs.org)

---

## The Problem

Feature flags are high-leverage runtime controls. As teams introduce segment rules, trait overrides, and canary rollouts in Flagsmith, unintended targeting interactions inevitably arise:

1. **Permission Leaks:** Internal or administrative controls (e.g. `staff_refunds`) accidentally exposed to general customers.
2. **Segment Regressions:** Modifying one segment rule silently inverts flags for adjacent customer cohorts.
3. **Manual Drift:** Flags toggled during incidents are forgotten, leading to untracked configuration drift between environments.
4. **Visibility vs Authorization:** Teams mistakenly assume client-side flags provide security boundaries rather than UI visibility gates.

**FlagTripwire** eliminates this uncertainty. It evaluates real Flagsmith environments across hypothetical user personas using transient traits, enforces declarative safety policies, detects regression diffs against golden baselines, and blocks breaking changes in CI/CD.

---

## Key Features

- 🎯 **Transient Persona Evaluation:** Evaluates flags via the official Flagsmith CLI (`--trait` overlays) without modifying or polluting Flagsmith identity storage.
- 🛡️ **Declarative Policy Engine:** YAML-based rules (`scenarios/policies.yml`) with severity tiers (`critical`, `high`, `medium`, `low`) that assert expected flag states per persona.
- 🔍 **Regression Watch:** Instant diffing between live evaluations and saved baseline snapshots to detect newly exposed features or dropped rules.
- 🔁 **Replay Lab:** Save test run snapshots and replay historical persona inputs (identities & transient traits) against the currently configured Flagsmith environment to detect runtime drift, identify state mutations, and verify historical regressions without modifying Flagsmith configuration.
- 💻 **Standalone CLI (`flagtripwire`):** Ergonomic terminal CLI with colored output, table formatters, and `--json` support for seamless CI pipeline integration.
- 📊 **Executive & Engineer Dashboard:** React 19 + Vite + Tailwind dark-themed dashboard featuring an interactive Persona Studio, Feature Flag Matrix, Policy Monitor, Regression Explorer, and Replay Lab.
- 🏪 **Demo E-Commerce Storefront (`ApexStore`):** Full e-commerce showcase demonstrating dynamic flag rendering, live persona switching, and instantaneous visual alerting of targeting leaks.
- 📄 **Auditable HTML/JSON Reports:** One-click generation of self-contained security and compliance reports for stakeholders.

---

## Monorepo Architecture

```
flagtripwire/
├── packages/
│   ├── core/               # Shared TypeScript domain logic
│   │   ├── adapter/        # Flagsmith CLI subprocess adapter (transient traits)
│   │   ├── personas/       # YAML persona manager and validation
│   │   ├── evaluator/      # Multi-persona evaluation matrix generator
│   │   ├── policies/       # Policy parser and assertion engine
│   │   ├── regression/     # Snapshot storage, diff comparator, and regression watch
│   │   ├── replay/         # Historical input snapshot storage and replay engine
│   │   └── reporting/      # Standalone HTML audit report generator
│   └── cli/                # Standalone CLI binary (`flagtripwire`)
├── apps/
│   ├── api/                # Express 5 REST API (bridge between dashboard and engine)
│   └── dashboard/          # React + Vite + Tailwind dark-mode SPA (Studio, Matrix, Policies, Regression, Replay Lab)
├── demo/
│   └── ecommerce/          # ApexStore sample application showcasing flag behaviors
├── infra/
│   └── flagsmith/          # Official Docker Compose configuration for self-hosted Flagsmith
├── scenarios/
│   ├── personas.yml        # Persona definitions and transient traits
│   └── policies.yml        # Declarative safety policies and assertions
└── docs/
    └── demo-walkthrough.md # Step-by-step failure injection & recovery guide
```

---

## Quickstart

### 1. Prerequisites
- **Node.js** >= 22 (Node 24 recommended)
- **Docker & Docker Compose** (minimum 4 GB RAM allocated)
- **Official Flagsmith CLI** v2 or later installed (`flagsmith --version`)

### 2. Start Self-Hosted Flagsmith
```bash
cd infra/flagsmith
docker compose up -d
```
Verify health:
```bash
curl http://localhost:8000/health/liveness/
# {"status":"ok"}
```

### 3. Environment Configuration
Create a `.env` file in the project root:
```env
FLAGSMITH_API_URL=http://localhost:8000
FLAGSMITH_ENVIRONMENT_KEY=<your-flagsmith-environment-key>
FLAGSMITH_API_KEY_localhost_8000=<your-admin-master-api-key>
PORT=4000
```
> **Security Rule:** Never commit `.env` or hardcode credentials. FlagTripwire strictly isolates admin credentials from frontend code.

### 4. Install & Build
```bash
npm install
npm run build
```

---

## CLI Usage

FlagTripwire provides a standalone CLI accessible via `npx flagtripwire`:

```bash
# Validate configuration, personas, policies, and Flagsmith CLI connectivity
npx flagtripwire validate

# Run evaluation matrix across all personas and enforce safety policies
npx flagtripwire test

# Save the current compliant state as a golden reference baseline
npx flagtripwire baseline save --name golden-v1

# Compare live Flagsmith state against the latest saved baseline (or pass -b <baseline-id>)
npx flagtripwire baseline compare

# Output evaluation in machine-readable JSON (ideal for CI/CD gates)
npx flagtripwire test --json

# Generate an auditable HTML safety report
npx flagtripwire report --format html --output compliance-report.html
```

---

## Declarative Configuration

### Personas (`scenarios/personas.yml`)
```yaml
personas:
  - identity: free_customer
    name: Free Tier Shopper
    group: customers
    traits:
      plan: free
      role: customer
      beta: false

  - identity: premium_customer
    name: VIP Member
    group: customers
    traits:
      plan: premium
      role: customer
      beta: false

  - identity: staff_member
    name: Operations Staff
    group: internal
    traits:
      plan: staff
      role: staff
      beta: true
```

### Safety Policies (`scenarios/policies.yml`)
```yaml
policies:
  - id: POL-001
    name: Staff Refund Tool Restriction
    severity: critical
    description: Internal refund controls must never be visible to non-staff customers
    when:
      role: customer
    assert:
      staff_refunds: false

  - id: POL-002
    name: Premium Loyalty Dashboard Access
    severity: high
    description: VIP loyalty dashboard is reserved strictly for premium tier members
    when:
      plan: premium
    assert:
      premium_dashboard: true

  - id: POL-003
    name: Beta Markdown Editor Confinement
    severity: medium
    description: Beta editor should only be accessible to registered beta testers
    when:
      beta: false
    assert:
      beta_editor: false
```

---

## Running the Applications

### API Server
```bash
npm run dev -w @flagtripwire/api
# Listening on http://localhost:4000
```

### Executive Dashboard
```bash
npm run dev -w @flagtripwire/dashboard
# Serving on http://localhost:5173
```

### ApexStore Demo Storefront
```bash
npm run dev -w @flagtripwire/demo-ecommerce
# Serving on http://localhost:3000
```

---

## Failure & Recovery Demo

A complete, step-by-step failure injection and recovery walkthrough is available in [docs/demo-walkthrough.md](file:///c:/Users/Arjun%20Patil/Downloads/Toggle%20wars/docs/demo-walkthrough.md):
1. **Clean Baseline:** All 3 policies pass (`POL-001`, `POL-002`, `POL-003`).
2. **Failure Injection:** Simulate an accidental global enablement of `staff_refunds` in Flagsmith.
3. **Tripwire Detection:** FlagTripwire fails in CI with exit code 1, catching the critical leak.
4. **Storefront Verification:** ApexStore immediately surfaces a security alert on the free customer view.
5. **Remediation & Recovery:** Correcting the targeting rule in Flagsmith returns the test suite to 100% PASS with 0 regression diffs.
6. **Replay Lab Verification:** Replay historical persona inputs (identities & transient traits) against the live Flagsmith environment to detect runtime drift and identify newly mutated feature states without altering or restoring historical Flagsmith configuration.

---

## Security Philosophy

1. **Flags Are Not Authorization:** Feature flags govern UI and feature rollout visibility. FlagTripwire policies detect targeting regressions, but backend APIs must always independently enforce RBAC / authorization tokens.
2. **Transient Traits Only:** No identity records or synthetic customer profiles are persisted to Flagsmith during test runs.
3. **Subprocess Isolation:** Evaluations invoke the official Flagsmith CLI using direct argument arrays (`child_process.spawn`) — never shell string concatenation.
4. **Secret Isolation:** Admin keys never reach browser bundles, logs, or reports.

---

## License

Apache License 2.0. Built for the **Toggle Wars 2026 Hackathon**.
