# CLAUDE.md — FlagTripwire

## Project Context

FlagTripwire is an open-source feature-flag testing and regression-protection toolkit for self-hosted Flagsmith, built for Toggle Wars 2026 Track 03.

You may be used as an independent code reviewer. The primary development agent is Antigravity.

## What To Review

When reviewing FlagTripwire code, focus on:

1. **Security**: No credentials in source, no shell injection, proper subprocess handling, no exposed secrets in frontend
2. **Flagsmith integration honesty**: Evaluations must use the real CLI, never mock or hardcode results
3. **Type safety**: TypeScript strict mode compliance, proper Zod validation
4. **Policy engine correctness**: YAML parsing, condition matching, assertion evaluation
5. **Regression detection accuracy**: Baseline comparison logic, diff detection
6. **CLI reliability**: Exit codes, error messages, JSON output format
7. **API correctness**: Input validation, error handling, proper HTTP status codes
8. **UI data integrity**: Dashboard must show real data, no fake metrics or dead buttons

## What Not To Change

- Do not restructure the npm workspace layout without discussion
- Do not replace the Flagsmith CLI adapter with a direct API client (the CLI adapter is a deliberate architectural choice)
- Do not add frameworks or libraries not in the approved stack without documenting why
- Do not endlessly rewrite working code for cosmetic reasons
- Do not modify `docker-compose.yml` (it is the official Flagsmith file)

## Architecture Quick Reference

```
packages/core/   → Shared business logic (TS, no framework deps)
packages/cli/    → CLI tool (Commander.js)
apps/api/        → Express REST API
apps/dashboard/  → React + Vite + Tailwind SPA
demo/ecommerce/  → Sample app for demo
scenarios/       → YAML configs (personas, policies)
```

## Key Commands

```bash
npm test                          # All tests
npm run test -w packages/core     # Core unit tests
npm run dev -w apps/api           # API dev server
npm run dev -w apps/dashboard     # Dashboard dev server
npx flagtripwire test             # CLI test run
```

## Important Files

- `packages/core/src/adapter/flagsmith-adapter.ts` — CLI integration (security-critical)
- `packages/core/src/policies/policy-engine.ts` — Policy evaluation logic
- `packages/core/src/regression/regression-comparator.ts` — Baseline diff logic
- `packages/core/src/types.ts` — Shared type definitions
- `scenarios/policies.yml` — Sample policy definitions
- `.env.example` — Environment variable template
