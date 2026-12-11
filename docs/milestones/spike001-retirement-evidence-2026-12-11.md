# spike-001 Retirement Evidence — 2026-12-11

**Result: RETIRED.** Owner decision 2026-12-11 ("Şimdi emekliye ayır")
following a read-only inventory. The dormant `spike-001` service record
and its branch-scoped env vars were deleted; nothing was serving
immediately before deletion, and no data existed to preserve.

## Pre-retirement inventory (read-only, 2026-12-11)

| Check | Observed |
| --- | --- |
| Service URL `https://xleysf70okhj533gk5sbm6qp.fra.prisma.build/health` | HTTP **404** (not serving) |
| Version URL `https://cv-620d89baa1a6.fra.prisma.build/health` | HTTP **503** (stopped version) |
| `service show publicApi --branch spike-001` | live version: none; url: unavailable; recent version `cpv_zfvxi2whzk156x1utsz22d9w` **stopped**, created 2026-10-13 (the SPIKE-001 deploy) |
| `postgres list --branch spike-001` | No databases |
| Branch env (spike-001 scope) | `COMPOSER_PUBLICAPI_ORIGIN`, `COMPOSER_PUBLICAPI_PORT` |
| Branch list | `spike-001` present as preview branch |

Assessment recorded before deletion: the "live stage" wording in
README/AGENTS was already stale — nothing served, no database existed,
and all historical evidence is preserved in git
([SPIKE-001 execution](../spikes/SPIKE-001-execution.md)).

## Commands executed

| Step | Command (shape) | Result |
| --- | --- | --- |
| Delete service | `prisma service delete publicApi --branch spike-001 --confirm publicApi` | `deleted: yes` |
| Delete branch env | `prisma project env delete COMPOSER_PUBLICAPI_ORIGIN --branch spike-001`, same for `COMPOSER_PUBLICAPI_PORT` | both deleted (platform did not auto-clean them with the service) |
| Preview-scope shared vars | — | **not touched** (`DATABASE_URL`, `DATABASE_URL_POOLED` remain) |

## Post-retirement state

- `prisma service list --branch spike-001` → "No services found".
- Service URL → **404**; version URL → **404** (was 503 before deletion).
- Branch-scoped env list for spike-001 → only the shared preview vars.
- Branch record `spike-001` still listed (the CLI exposes no
  branch-deletion subcommand); it holds no services, databases, or
  branch variables. Panel-side branch deletion remains optional.
- The `spike-001` name stays reserved: `scripts/deploy.mjs` refuses it
  (#18), and any redeploy to that environment would recreate resources
  and still requires explicit approval.
- Historical documents (SPIKE-001 gate/execution, B1 evidence, B2
  records) are preserved as written; only current-baseline files
  (README, AGENTS, module/deploy-guard comments) were updated.
  The frozen `/health` body value `"spike-001"` is a contractVersion
  string, not a stage reference, and is unchanged.
