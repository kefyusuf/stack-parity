# StackParity — Agent Operating Rules

## Thesis

**One product. Many stacks. One contract.**

Build a production-shaped, open-source reference application demonstrating how independent TypeScript frameworks coexist in one product.

## Current gate: B1 COMPLETE — B2 COMPLETE incl. cloud unit 3 (2026-12-11)

B1 is fully closed (definition gate Issue #4/PR #5 on 2026-10-27; `GET /products` merged `363242c`, Issue #6/PR #7; AC-06 passed on an isolated, torn-down stage — [stage evidence](docs/milestones/B1-ac06-stage-evidence-20261029.md)). The `spike-001` environment was retired on 2026-12-11 (dormant service record and branch env vars deleted; empty branch record remains — [retirement evidence](docs/milestones/spike001-retirement-evidence-2026-12-11.md)); its name stays reserved by the deploy guard (#18).

**B2 — read-path deepening (`GET /products/:id` + Customer read model): COMPLETE** — B2-D closed 2026-10-29, units 1–2 merged (PR #9), unit 3 cloud re-verification **PASSED** 2026-12-11 on the disposable `b2-read-deepening` environment, torn down ([stage evidence](docs/milestones/B2-cloud-stage-evidence-2026-12-11.md)). Decisions D-B2-01..03: bare single-resource object reusing `ProductReadItem`; `404 {"error":"product not found"}` for unknown ids (distinct from 503); `Customer {id, email, name}` with RFC 2606 `.test` fixture. Owner enforcement since added: `GET /customers` requires a bearer token (#19), deployments require an explicit non-`spike-001` stage (#18), CI `typecheck + test + build` is required on `main` (#17/#30). The coordinated Composer/ORM upgrade (#14, PR #33) is merged with the migration hash-rewrite applied (#27 addendum; fresh-DB replay proven, rc.17-era databases still untouched). Owner red line: **Next.js and any Vercel-developed stack/tooling are rejected** ([HOLD.md](docs/roadmap/HOLD.md); Turborepo removed 2026-12-11, #23); sequence: data deepening → Astro → NestJS. The portable conformance corpus (#26) gates any second stack; pagination remains deferred by owner decision (#20).

Read `docs/milestones/B2-read-deepening-gate.md`, `docs/milestones/B1-product-read-api-gate.md`, and `docs/milestones/B1-i-implementation-evidence-20261028.md` before making changes. Historical records (bootstrap brief, spike/gate documents) describe their own revision's state; this section is the current baseline.

## Non-negotiable boundaries

1. **Share contracts, not implementations.** Framework-specific handlers, services, hooks, composables and repositories stay in their respective apps.
2. **A framework requires a product role.** Do not scaffold a technology simply to expand a showcase.
3. **Roadmap is not active scope.** Do not implement HOLD work.
4. **Logical boundaries are not automatic microservices.** Avoid unnecessary deployables.
5. **One platform for V0.1:** Prisma Compute. **One planned database platform:** Prisma Postgres; no database in B0.
6. **No speculative abstraction.** Do not introduce adapters for hypothetical second providers or frameworks.
7. **Evidence before expansion.** Tests, build output, runtime checks and reachable service results must support completion claims.
8. **No secret material in Git.** Record redacted commands and service URLs only.
9. **Sponsorship is not a technical requirement.** Do not distort architecture to promote a vendor.
10. **Document uncertainty.** Mark unknown or blocked states honestly; never label an unverified remote deploy PASS.

## Execution workflow

Use small scoped issues/PRs. Choose NOW / NEXT / HOLD / REJECTED for new proposals. Start with a narrowly scoped technical spike when assumptions are uncertain. For implementation, use small verifiable units, tests when the behavior warrants them, and a review against the active brief before merging.

The project is agent/provider agnostic. Matt Pocock's workflow concepts may help organize work, but no proprietary agent configuration or global skill dependency is required.

## Completion report

Every technical PR must report:
- scope and changed paths;
- exact checks executed and their results;
- evidence against acceptance criteria;
- unresolved issues and known limitations;
- any deviations from the active milestone.
