# B2 Migration Contract — Evidence Record (2026-12-11, #27)

## Classification

The B2 migration artifact is **fresh-init-only**: a single cumulative
migration (`from: null` → Product+Customer) for **empty** databases.
It is not a replayable B1→B2 data-preserving upgrade, and it proves no
general migration lifecycle. PR #9 excluded deploying it onto the
existing `spike-001` (Product-only) database; the deploy guard (#18)
now refuses that stage mechanically. No production or in-place-upgrade
claim is made anywhere in this record.

## Bound artifacts (drift check)

Recompute with `sha256sum` on a clean checkout; values must match:

| Artifact | SHA-256 |
| --- | --- |
| `services/public-api/contract.prisma` (authored) | `dda41d33b3c6064db75e53ffa82e13678a0ec5ff618927b2509d273557cc112a` |
| `services/public-api/contract.json` (emitted, rc.17 format) | `371cd3030e1f7d12ea0e313b3285fba685157060325da5206ca757fc66b88b8c` |
| `services/public-api/contract.d.ts` (emitted types) | `2c03eb2ae0c74ad3f7ab620aa6549acc148e70b3d5b5015da286ecbf0e40becb` |
| `migrations/app/20261031T2323_init/migration.ts` | `5d52cada87ed8fd9fb0441eeaf88c35ab7be842b5c748e31c7b28d51f201bbe0` |
| `migrations/app/20261031T2323_init/ops.json` | `9519213b1cf5f551825bd61d13182b2aabe843f7d6f3977c374a338f0a063e4f` |
| `migrations/app/20261031T2323_init/migration.json` | `456c0b7066cc61354e5654d56f840b325a711cb6b86a4d369586d750344bed75` |
| `migrations/snapshots/1df0823…/contract.json` | `614318aaa80a493fadf228231a502c1f1d326aea3fabb15afc0c3f484eeba7fa` |
| `migrations/snapshots/1df0823…/contract.d.ts` | `37818afafb8737841388eeb5832474cf887633d760c64eec289f51b16ecf52da` |

Migration metadata (`migration.json`): `from: null`,
`to: 1df0823409b236d683b32ee7484562d0d51ae9986d12fe55b7d5cefa1c8c2dd3`,
`migrationHash: a60a592cfbb56909844ab1ed74d39c56a5308dfad3b73dc2741f6c18e70409f7`,
created `2026-10-31T23:23:31.039Z`. Operations: create schema
`public`, create `Product` and `Customer` tables (text PKs).

Why cumulative: commit `2e2d703` records that rc.17 self-attestation
resets the origin to `null` and the chain builder did not accept a
second from-null delta, so B1+B2 were squashed into one init. That is
a deliberate disposable-stage workaround, preserved in Git history;
historical migrations are never rewritten here.

## What is proven vs. not proven

| Claim | State |
| --- | --- |
| Authored contract ↔ emitted artifacts ↔ snapshot bytes are mutually consistent at the digests above | **Proven** (this record's drift check; B1 attestation reproduced its hash the same way) |
| Self-attestation (snapshot addressed by its rc.17 storage hash) | **Observed, rc.17 semantics** — attestation is not application proof |
| B1 Product-only migration applied by Composer bootstrap (local) and on cloud AC-06 stage | **Proven historically** (B1 evidence docs) |
| B2 cumulative migration applied by the tooling to a fresh disposable database | **Not yet evidenced end-to-end** — PR #9 listed persistence proof + cloud verification as remaining unit 3. The #22 docker proofs (2026-12-11) exercised tables created by hand-written DDL identical to the migration ops, plus the atomic seed — that validates data operations, not the migration package's application path. |
| Replay/upgrade of a populated B1 database to the B2 contract | **Not supported, never attempted** — fresh-init-only (above) |
| Application of the cumulative init onto a non-empty incompatible database (rc.17) | **Unverified — must not be attempted on any live stage** (#18 guard refuses `spike-001`; disposable-stage precondition is an empty database) |
| Same attempt under rc.28 tooling (#14 branch) | **Observed fail-safe error before DDL**: `MIGRATION.PATH_UNREACHABLE` / `SNAPSHOT_CONTENT_MISMATCH` (snapshot content recomputes to the rc.28 hash `ca7d333…`) — no partial application observed in the disposable docker dev attempt |
| Repeat-invocation behavior of the migration itself | **Unknown** (seed idempotency is proven; migration re-application is a different property and stays gated) |

## Supported-evolution decision (pending, via #14)

Before any persistent stage or further schema-evolution milestone, the
migration-chain strategy must be decided through #14 (official
app-upgrade hash-rewrite procedure, `skills/prisma-8/upgrading/app`)
or a separate ADR. A future upgrade gate must demonstrate, on
disposable databases only: B1 fixture preservation, expected Customer
schema after upgrade, failed-upgrade disposition, and repeat-invocation
behavior. Until then: empty-database fresh-init on disposable stages
only, with the #18 guard and explicit owner GO per stage.

## Boundaries

No credentials, live migrations, schema mutation on existing databases,
deployments, or cleanups are authorized by this record. `spike-001`
remains untouched. Collection reads remain bounded to fixture-scale
datasets (seed: 1 product / 1 customer; local proofs ≤ 3 products)
until a pagination contract is separately approved (#20).

## Addendum (2026-12-11, #14 step 1A on the upgrade branch)

The official hash-rewrite procedure has now been applied **on the
`upgrade/composer-orm-14` branch only** (PR #33), following the
rc.25→rc.26 upgrade step taken together with rc.27/rc.28
(`skills/prisma-8/upgrading/app/upgrades/8.0.0-rc.25-to-8.0.0-rc.26`):
`stored-files-format-version` script, then `contract-hash-inputs`
script (each once, project folder `services/public-api`), then
`prisma contract emit`. rc.27→rc.28 requires no changes. The planned
`migration.ts` was **not** re-run after the rewrite, per the procedure.

Hash mapping (old → new): storage
`1df0823… → ca7d333867f83c2a657e07fee926c4e0e3f896b40eeb144344036ee59235555b`
(the same value the rc.28 emitter produces for the unchanged authored
contract); migrationHash `a60a592c… → fa842e4a…`; `ops.json` is
byte-identical (operations unchanged — the rewrite is format/hash-only).
`prisma migration check` passes; graph is now `∅ → ca7d333…` (3 ops)
with `@contract == ca7d333…`. New artifact digests on that branch
(full SHA-256): contract.json
`7761b85b6ebc71bc358ae6950e0374ea73e6840d1f47baf9088fdab99a74d14f`,
contract.d.ts
`1445f0bf90f904113fb2a45354e2296594d6ff2050cf72afa08fcf0d73adfea3`,
migration.json
`8b1314813d8ce74020c303932ac9af3357c221ec67a3d8942ea27749918d4f87`,
migration.ts
`f253b4472903cd997103b10d0dd8a1850af8f47073aee4ed333753595602f62c`,
snapshot contract.json
`924e8a6b9602360c708de3aed8842c7b8cf1db3dfc12527df6c66ea2487d74be`,
snapshot contract.d.ts
`20792d1b18bac9b89ff85c43ab5e0699050caf0d9a74ed5800a35de5946403d5`.
The authored `contract.prisma` is unchanged.

Disposable-database proofs on the rewritten tree (local Docker
Postgres 17 + Linux dev container; nothing persistent touched):

- Fresh empty DB: `prisma db migrate --to @contract` applied the init
  (3 ops) and signed `ca7d333…`; repeat run reports
  `Already up to date`; `prisma db verify` matches (signature + schema).
- Incompatible DB (Product with a wrong column): migrate stops with
  `MIGRATION.SCHEMA_VERIFY_FAILED` — "The failed apply changed
  nothing"; no partial DDL (Customer table absent afterwards).
- Atomic seed + serverless keyed lookup exercised against the
  migration-created DB (known id → row, unknown → `null`).
- `prisma dev --detach --fresh` (Linux container) converges through
  the Composer deploy lowering (`database.migration: Applied 1
  migration(s)`); e2e over HTTP: health 200 frozen, products list,
  keyed detail 200, unknown 404, customers anon/wrong-token 401.
  Authorized customer read could not be proven through the local
  emulator — Composer injects service env explicitly and neither shell
  env nor a local `.env` reaches the service — so the cloud runbook
  (step 1B) must provision `CUSTOMER_READ_TOKEN` as service env; the
  authorized path itself is covered by seam/conformance tests.

Updated classification for the rewritten tree: fresh-DB replay
`∅ → @contract` is tooling-proven locally. Databases created under
rc.17 (notably `spike-001`) remain on the old format, untouched; an
in-place sign+migrate adoption of a populated rc.17 database is still
**not** demonstrated and remains gated. This addendum changes no
main-branch state until PR #33 merges.
