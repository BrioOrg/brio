---
description: Codegen, API client, env config, and Prettier-hook conventions established with the initial web setup
globs: "{web,packages}/**/*.{ts,tsx,js,jsx,json,css}"
alwaysApply: false
---

# Frontend conventions — codegen, api-client, env, formatting

## OpenAPI code generation

- Generator: `openapi-typescript` (pure types, no runtime) + `openapi-fetch` (typed fetch wrapper).
- Generated output: `packages/api-client/src/generated/schema.d.ts` — **gitignored, do not commit**.
- Regenerate: `pnpm generate:api` against a running backend (`API_BASE_URL` controls the source URL).
- The typed client factory (`createApiClient`) lives in `packages/api-client/src/client.ts` and wraps `openapi-fetch` with the generated `paths` type.

## Manual typed wrappers

Actuator endpoints (e.g. `/actuator/health`) are not captured by springdoc-openapi by default.
Until `springdoc.show-actuator=true` is added to the backend config, wrap them manually in
`packages/api-client/src/health.ts` with a Zod-validated response type.
Once they appear in the spec, replace the manual wrapper with a generated typed call via `createApiClient`.

## `@brio/api-client` package rules

- Ships TypeScript source; **no build step**. Next.js uses `transpilePackages`, Vitest uses a path alias.
- Must have **zero** Next.js, React, or any web/mobile framework imports. Expo will reuse it as-is.
- All external API responses must be validated with **Zod** at the boundary.

## Environment variables

| Variable | Used by | Purpose |
|---|---|---|
| `API_BASE_URL` | `pnpm generate:api` (Node script) | URL of the backend to fetch the OpenAPI spec from |
| `API_INTERNAL_URL` | Next.js **server** at runtime (SSR, route handlers, dev rewrite) | Backend URL the server calls — `http://localhost:8080` in dev, `http://backend:8080` in compose |
| `TUTEUR_REQUEST_CAP` | Next.js server at runtime | Tutor per-session question cap (default 20), handed to the client via `ChapterInteractionProvider` |

- **The browser never gets a backend URL.** It calls `/api` on its own origin — Caddy
  routes it in a deployed environment, the dev-only rewrite in `next.config.ts` locally
  (ADR 0024 §5). Resolve the base with `apiBaseUrl()` (`web/lib/api-base-url.ts`), at call
  time, never in a module-level constant.
- **No `NEXT_PUBLIC_*` for anything that varies by environment.** Those are inlined at
  build time, so the image would need a rebuild per environment. Read a server variable
  at request time and pass the value down as a prop.
- Never hardcode any of these in source — always read from `process.env`.

## Formatting vs linting

- **Prettier** is the formatter. It runs automatically via the PostToolUse hook in
  `.claude/settings.json` on every edit to `/web` and `/packages` files.
- **ESLint** handles code quality only. `eslint-config-prettier` is always the last entry in
  `eslint.config.mjs`, disabling all rules that conflict with Prettier's decisions.
- **Do not add `eslint-plugin-prettier`** — it duplicates the hook and causes fights.

## Testing

- Tests live alongside their subjects under `__tests__/` directories.
- Tests must not require a running backend. Mock `fetch` with `vi.stubGlobal`.
- Async Server Components can be called directly as functions: `render(await Page())`.
- Use `vi.resetModules()` in `beforeEach` so module-level env reads are re-evaluated per test.

## E2E (Playwright)

- Specs live in `web/e2e/` and run with `pnpm test:e2e` (also in CI). Chromium only: a desktop
  project and a `mobile` one (Pixel 7, touch).
- They run against `web/e2e/fake-backend.mjs`, not the real backend. It serves chapters straight
  from `content/`, stripped the way ingestion strips them, so fixtures never drift.
- They run on the **production build**, like a deployed environment: `web/e2e/edge.mjs` plays
  Caddy's part on port 3100, sending `/api` to the fake backend (8099) and the rest to the built
  server (3101). Playwright starts all of it.
- `pnpm test:e2e` builds first. `playwright test` alone runs on the last build: rebuild after
  changing the app.
- CI splits them over three machines (job `e2e`); one part locally: `pnpm test:e2e -- --shard=1/3`.
- A test that needs another endpoint adds a route to the fake backend, returning only what the
  real backend would return.
