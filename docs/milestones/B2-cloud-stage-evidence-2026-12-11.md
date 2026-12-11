# B2 Cloud Stage Evidence — Isolated Disposable Environment (2026-12-11)

**Result: `CLOUD_STAGE_PASSED` (disposable, torn down).** The B2 read slice
(`GET /products/:id`, authorized `GET /customers`) deployed from `main`
@ `d46ec52` (includes the #14 coordinated toolchain upgrade + rc.28
migration hash-rewrite) to a new isolated environment, applied its
migration through the deploy lowering, seeded privately, served
database-backed reads including the keyed product detail, and was fully
torn down with the seed credential revoked and environment variable
deleted. **B2 unit 3 is closed.** This is a disposable verification
stage, not a production release; `spike-001` was never targeted.

## Provenance and credential hygiene

- Approval: owner GO for step 1B on 2026-12-11 ("onaylı devam et").
  Environment: `b2-read-deepening` (preview branch, isolated copy);
  immediate teardown after evidence, per the B1 AC-06 pattern.
- Authentication: interactive browser sign-in (`prisma auth login`),
  completed by the owner in the in-app browser; CLI session stored
  locally (`kefyusuf@gmail.com`, Personal workspace). No service-token
  file was created. The owner may end the session with
  `prisma auth logout` at any time.
- Project: existing `stack-parity`
  (`proj_q0grrd4tmva01a7jw64q2sc4`, eu-central-1), linked locally
  (`prisma project link stack-parity`; link stored in git-ignored
  `.prisma/local.json`).
- `CUSTOMER_READ_TOKEN` was generated locally (value never printed or
  committed), written to a temporary dotenv file outside the repo, and
  provisioned branch-scoped
  (`prisma project env add --file … --branch b2-read-deepening`),
  then deleted at teardown. This resolves the local-emulator
  limitation found in step 1A: cloud services receive the variable
  from project env at deploy time.
- The database is hosted Prisma Cloud Postgres; Docker was used only
  for local proofs, never for this stage's data path.

## Execution record

| Step | Command (shape) | Result |
| --- | --- | --- |
| Build | `pnpm build` | fresh `dist/server.mjs` (568 modules) |
| Env provision | `prisma project env add --file <temp> --branch b2-read-deepening` | `CUSTOMER_READ_TOKEN` created, branch scope |
| Deploy | `prisma deploy --entry module.ts --environment b2-read-deepening --report <temp>` | **exit 0**, 26.5s; `database.migration: Applied 1 migration(s) (3 operation(s))`; service `cps_rpmgy4dktof2y3qk3h5vf5i1`, database `db_ay4z1ggz2gdv8muqc034pwam`; URL `https://rpmgy4dktof2y3qk3h5vf5i1.fra.prisma.build`. (`CONFIG.ENTRY_MISSING` on the first attempt without `--entry` — no resources created.) |
| Seed credential | `prisma postgres connection create <db-id> --name b2-seed` | one-time URL captured to a temp file (151 bytes, **never displayed**); file deleted after use |
| Private seed | `DATABASE_URL=<one-time URL> pnpm --filter @stack-parity/public-api seed` | `1 product fixture row(s) ensured; table now holds 1 row(s)` / `1 customer fixture row(s) ensured; table now holds 1 row(s)` (counts-only output; pg printed an SSL-mode notice, seed succeeded) |
| Revoke seed credential | `prisma postgres connection delete con_… --confirm <id>` | deleted immediately after seeding |

## External verification (host `curl`, outside the platform)

Pre-seed (migration-created empty tables):

```
GET /health            → 200 {"status":"ok","contractVersion":"spike-001"}
GET /products          → 200 {"products":[]}
GET /products/p-001    → 404 {"error":"product not found"}
GET /customers (anon)  → 401 {"error":"unauthorized"}
GET /customers (token) → 200 {"customers":[]}
```

Post-seed:

```
GET /products          → 200 {"products":[{"id":"p-001","name":"Sample Product"}]}
GET /products/p-001    → 200 {"id":"p-001","name":"Sample Product"}   (keyed lookup, DB-backed)
GET /customers (token) → 200 {"customers":[{"id":"c-001","email":"customer-001@stack-parity.test","name":"Sample Customer"}]}
```

## Teardown record

| Step | Result |
| --- | --- |
| `prisma service delete stack-parity.publicApi --branch b2-read-deepening --confirm …` | deleted; branch service list empty; public URL now returns 404 |
| `prisma postgres delete db_ay4z… --confirm <id>` | database deleted (one earlier service-delete attempt with the short node name failed `SERVICE.SELECTION_INVALID` and changed nothing) |
| `prisma project env delete CUSTOMER_READ_TOKEN --branch b2-read-deepening` | deleted |
| Local secret files (token dotenv, seed URL, connection output) | removed |
| Branch record `b2-read-deepening` | still listed as an empty preview branch — the CLI exposes no branch-delete subcommand; it holds no services, databases, or variables. Deleting the empty branch record in the panel is optional/cosmetic. |

`spike-001` invariance: no mutating command in this run targeted it.
A read-only inventory afterwards shows its branch and `publicApi`
service record (`cps_xleysf70okhj533gk5sbm6qp`, not deployed) intact.
Step 1A prerequisite (migration hash-rewrite + local proofs) is
recorded in PR #33 and the #27 evidence addendum; #14 closes with
this evidence.
