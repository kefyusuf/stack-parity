# Dependency Advisory Triage — 2026-12-11 (#16)

Method: `pnpm audit --json` inventories + `pnpm why <pkg>` dependency
paths + deployed-bundle reachability from the module comments embedded
in `services/public-api/dist/server.mjs` (30 distinct packages). GitHub
Dependabot alerts were cross-checked; the lockfile is the source of truth.

## Headline movement

| Tree | Critical | High | Moderate | Low | Total |
| --- | --- | --- | --- | --- | --- |
| `main` morning of 2026-12-11 | 1 | 29 | 48 | 4 | 82 |
| `main` after direct bumps (#24/#28/#29/#31) | 0 | 26 | 48 | 4 | 78 |
| This change (security overrides) | 0 | 0 | 1 | 0 | **1** |

## Reachability first

The deployed bundle (`dist/server.mjs`) reaches **only** the direct
`hono@4.13.24`, the contracts package, and the Composer/ORM runtime
packages. None of the vulnerable transitive chains below are present in
it (verified by enumerating `.pnpm/` module comments in the bundle:
no `tar`, `glob`, `lodash`, `valibot`, `minimatch`, `@hono/node-server`,
`hono@4.11.4`, `@prisma/dev`, `alchemy`, or `@vercel/nft`). They live in
two tooling chains:

- `@prisma/dev` (via `alchemy` ← Composer): local dev emulator server.
- `@vercel/nft` (via `@mapbox/node-pre-gyp`, `glob`): deploy-time file
  tracing on operator/CI machines.

That lowers runtime exposure, but tooling on developer machines and CI
is still worth patching — hence the overrides below rather than waivers.

## Per-package disposition

| Package | Was | Disposition |
| --- | --- | --- |
| `cross-spawn` (critical, Windows command injection) | 7.0.6 via execa/Prisma CLI tooling | **Fixed** — PR #29 → 7.1.2 |
| `ws` (high, memory-exhaustion DoS) | 8.22.0 transitive | **Fixed** — PR #28 → 8.23.2 |
| `hono` direct (bundle-reachable) | 4.13.16 | **Fixed** — PR #24 → 4.13.24 (latest 4.x; 5.0 evaluated after #26) |
| `hono@4.11.4` (high/moderate/low, 26 advisories) | `@prisma/dev` chain | **Fixed by override** `hono@<4.13.16 → ^4.13.16` (resolves 4.13.24) |
| `@hono/node-server` (high/moderate) | 1.19.9 via `@prisma/dev` | **Fixed by override** `→ ^1.19.18`; residual moderate (patched in ≥2.1.3, a major) **dispositioned** — local emulator on localhost only; forcing a major onto the vendor dev server risks breaking `prisma dev` for a dev-only endpoint. Revisit with #14. |
| `lodash` (high template code-injection; moderate prototype pollution) | 4.17.21 via chevrotain ← `@prisma/dev` | **Fixed by override** `→ ^4.18.1` |
| `valibot` (moderate) | 1.2.0 via `@prisma/dev` | **Fixed by override** `→ ^1.4.2` |
| `glob` (moderate) + `minimatch` (moderate) | via `@vercel/nft` | **Fixed by overrides** `glob → ^14.0.6`, `minimatch → ^11.0.8` |
| `tar` (22 high + 1 moderate, extraction escapes) | 7.5.22 via `@mapbox/node-pre-gyp` ← `@vercel/nft` | **Fixed by override** `tar@<8.0.2 → ^8.0.2` (resolves 8.1.7) |

## Verification of the overrides (2026-12-11)

Overrides were added by `pnpm audit --fix` and then verified beyond the
lockfile diff, because two of them (`glob`, `tar`) cross majors:

- `pnpm install --frozen-lockfile`, `pnpm check`, `pnpm lint`, fresh
  `pnpm build` — green.
- `@vercel/nft` file tracing exercised against the built
  `dist/server.mjs` (completes, no errors); `tar` (via node-pre-gyp)
  loads at 8.1.7.
- `prisma dev module.ts` converges to `ready` in the Linux dev
  container (config evaluation with the forced `hono`/`@hono/node-server`
  versions; the pre-existing `capnp-es` TypeScript peer warning is
  unrelated and predates this change).

## Cadence and follow-ups

- Dependabot: weekly minor/patch groups + security updates; the
  Composer/ORM/Prisma CLI family stays manually coordinated until #14.
- On the #14 branch the vendor chain improves this further (23
  remaining, all `tar` in the nft chain before overrides) — expect to
  carry at least the `tar` override across #14 until upstream moves.
- Re-run `pnpm audit` for every dependency PR; a non-zero count is
  acceptable only with a recorded disposition like the node-server one
  above. CI does not yet gate on `pnpm audit` because of that single
  dispositioned moderate.
- CodeQL (`codeql.yml`) now covers first-party code paths; transitive
  advisories remain Dependabot/audit territory.
