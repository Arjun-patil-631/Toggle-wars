# AGENTS.md — FlagTripwire

## Project Overview

**FlagTripwire** is an open-source feature-flag testing and regression-protection toolkit built for self-hosted Flagsmith. It is a submission for Toggle Wars 2026, Track 03.

**Tagline:** Test. Detect. Replay.

## Architecture

- **Monorepo** using npm workspaces
- `packages/core` — Shared TypeScript business logic (evaluator, policy engine, regression, personas)
- `packages/cli` — Standalone CLI tool (`flagtripwire` commands)
- `apps/api` — Express REST API serving the dashboard
- `apps/dashboard` — React + Vite + Tailwind dark-themed SPA
- `demo/ecommerce` — Sample e-commerce app for demonstration
- `scenarios/` — YAML persona and policy definitions

## Key Technical Decisions

1. **Flagsmith CLI adapter**: All flag evaluations go through the official `flagsmith evaluate` CLI via `child_process.spawn`. Never concatenate user input into shell commands.
2. **Storage**: JSON files in `.flagtripwire-data/` directory. Storage is behind an interface for future upgrades.
3. **No Flagsmith mutation**: FlagTripwire is read-only — it evaluates flags but never modifies Flagsmith configuration programmatically.
4. **Transient traits**: Persona traits are passed as `--trait` arguments. We do not persist identities into Flagsmith.

## Development Commands

```bash
# Install all dependencies
npm install

# Start Flagsmith (Docker)
docker compose up -d

# Start API server (development)
npm run dev -w apps/api

# Start dashboard (development)
npm run dev -w apps/dashboard

# Run all tests
npm test

# Run core unit tests
npm run test -w packages/core

# Run CLI tests
npm run test -w packages/cli

# Run integration tests (requires running Flagsmith)
FLAGSMITH_INTEGRATION=true npm run test:integration

# Build all packages
npm run build

# CLI usage
npx flagtripwire test
npx flagtripwire baseline save
npx flagtripwire baseline compare
npx flagtripwire report
```

## Environment Variables

Copy `.env.example` to `.env` and configure:

- `FLAGSMITH_API_URL` — Self-hosted Flagsmith API (default: `http://localhost:8000/api/v1/`)
- `FLAGSMITH_ENVIRONMENT_KEY` — Environment key from Flagsmith dashboard (required, secret)
- `API_PORT` — FlagTripwire API port (default: `4000`)
- `DATA_DIR` — Storage directory (default: `./.flagtripwire-data`)

## File Conventions

- TypeScript strict mode everywhere
- Zod for runtime validation
- YAML for user-facing configuration (personas, policies)
- JSON for internal storage
- Vitest for testing
- ESM imports

## Security Rules

- **Never** commit `.env` or any credentials
- **Never** expose `FLAGSMITH_ENVIRONMENT_KEY` in frontend code
- **Never** use shell execution (`exec`) — always `spawn` with argument arrays
- **Never** auto-modify Flagsmith configuration
- Always validate YAML input before processing
- Always apply subprocess timeouts (30s default)

## Testing Philosophy

- **Unit tests**: Use fixtures for parser/formatter tests. Label fixtures clearly.
- **Integration tests**: Require a running Flagsmith instance. Skip gracefully if unavailable.
- **Never** present mocked results as live Flagsmith data.
- **Never** hardcode expected flag values in tests that claim to test real evaluations.

## Project Status Tracking

Work proceeds through milestones 0–9. See `docs/implementation-plan.md` for the full sequence. Each milestone has explicit acceptance criteria that must be verified before proceeding.
