# StackParity

**One product. Many stacks. One contract.**

StackParity is an open-source, production-shaped reference project exploring how distinct TypeScript stacks can coexist within one product through stable contracts and independently verifiable deployment boundaries.

> **Status (2026-12-11): B1 and B2 both closed, including cloud verification.**
> B1 (`GET /products`) passed its cloud acceptance on an isolated, torn-down stage (2026-10-29, [stage evidence](docs/milestones/B1-ac06-stage-evidence-20261029.md)). B2 read-path deepening (`GET /products/:id`, authorized `GET /customers`) merged via PR #9 and passed cloud re-verification on the disposable `b2-read-deepening` environment on 2026-12-11 ([stage evidence](docs/milestones/B2-cloud-stage-evidence-2026-12-11.md)), including the coordinated Composer/ORM upgrade (#14) and migration hash-rewrite (#27). The `spike-001` environment was retired on 2026-12-11 ([evidence](docs/milestones/spike001-retirement-evidence-2026-12-11.md)); its name stays reserved by the deploy guard. Baseline reconciliation: issue #25.

## Current service surface

One deployable (`services/public-api`, Hono) behind the shared `@stack-parity/contracts` types:

| Endpoint | Behavior |
| --- | --- |
| `GET /health` | `200 {"status":"ok","contractVersion":"spike-001"}` — liveness only; frozen since B0. |
| `GET /products` | `200 {"products":[...]}` sorted by id; `503` when the database read fails. |
| `GET /products/:id` | `200 {"id","name"}` (bare resource); `404 {"error":"product not found"}` for unknown ids; `503` when the read itself fails. |
| `GET /customers` | Requires `Authorization: Bearer <CUSTOMER_READ_TOKEN>`; `401 {"error":"unauthorized"}` (before any read) when missing/wrong/unconfigured; then `200 {"customers":[...]}` or `503`. |

- Without a database the standalone runner fails closed: read endpoints answer `401` (customers, unauthenticated) or `503` — never fabricated data.
- Fixture data is synthetic only (RFC 2606 `.test` emails). Real customer data requires a separate owner policy decision before loading (#19).
- The B2 migration is a **cumulative fresh-init** artifact for empty databases only; it must not be deployed onto the retired `spike-001` environment (#27). Deployments go through the guarded entry point: `pnpm compute:deploy -- --stage <disposable-stage>` (missing stage and the reserved `spike-001` name are refused, #18).
- Deterministic seed against a disposable database: `DATABASE_URL=<connection string> pnpm --filter @stack-parity/public-api seed` (atomic; counts-only output; connection string stays outside Git — see `.env.example`).

## Quality gates

- `pnpm install --frozen-lockfile` → `pnpm check` (typecheck + tests) → `pnpm build` (fresh service bundle).
- CI runs exactly these on every pull request (`typecheck + test + build`, required by branch protection since #30). Turborepo was removed by owner decision (#23).
- Scope and acceptance history: [B1 gate](docs/milestones/B1-product-read-api-gate.md), [B2 gate](docs/milestones/B2-read-deepening-gate.md) (D-B2-01..03 frozen), [HOLD](docs/roadmap/HOLD.md).

## Intended reference application (not implemented)

Later milestones may add Astro (content) and NestJS (business workflows), each behind its own acceptance gate and the portable conformance corpus (#26). **Next.js and any Vercel-developed stack or tooling are rejected** (owner decision, 2026-10-29; Turborepo removal 2026-12-11) — see [HOLD.md](docs/roadmap/HOLD.md). SPIKE-001 evidence: [execution record](docs/spikes/SPIKE-001-execution.md).

## Principles

- One product, not a collection of unrelated tutorials
- Share contracts, not framework-specific implementations
- Frameworks must earn a real product role
- Evidence before expansion
- Prisma Compute is the initial deployment target, not a permanent lock-in requirement

Read the [B0 Bootstrap Brief](docs/bootstrap-brief-v0.1.md) (historical), [adaptation ADR-0001](docs/adr/0001-project-thesis-and-boundaries.md), and [Issue #1](https://github.com/kefyusuf/stack-parity/issues/1).

## Local development

Prerequisites: Node.js 24 (`.nvmrc`), Bun 1.4.3, pnpm 11.28.5 (via `packageManager`). Either install natively or use Docker Compose (`Dockerfile.dev`, see [SPIKE-001 Docker development](docs/spikes/SPIKE-001-docker.md)).

```bash
pnpm install --frozen-lockfile
pnpm check        # typecheck + tests
pnpm build        # fresh services/public-api/dist/server.mjs
pnpm --filter @stack-parity/public-api dev:standalone   # http://127.0.0.1:3000/health
```

**Boundary:** the standalone smoke check is a liveness signal only — it is not proof of Prisma Composer/Compute behavior or database-backed acceptance; those gates were verified separately as documented in the milestone evidence.

## License

[MIT](LICENSE).
