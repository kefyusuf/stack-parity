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
