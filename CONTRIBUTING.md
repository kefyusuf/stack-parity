# Contributing

StackParity is a production-shaped reference application. Small, scoped,
evidence-backed changes fit best — see `AGENTS.md` for the operating rules
(boundaries, NOW/NEXT/HOLD/REJECTED, completion reports).

## Setup

Prerequisites: Node.js 24 (`.nvmrc`), Bun 1.4.3, pnpm 11.28.5 (pinned via
`packageManager`). Docker Compose is an alternative toolchain
(`compose.yaml`).

```bash
cp .env.example .env   # optional; placeholders only, never real secrets
pnpm install --frozen-lockfile
```

## Before opening a PR

Run the same gates CI runs (the `typecheck + test + build` check is
required on `main`):

```bash
pnpm check     # typecheck + tests (service suite + root script suites)
pnpm lint      # Biome lint over source and scripts
pnpm build     # fresh service bundle; verify dist/server.mjs exists
```

If your change touches contracts (HTTP or ORM data), say so explicitly in
the PR and check `packages/contracts` and `services/public-api/contract.prisma`
boundaries — HTTP contracts and the ORM data contract are separate, versioned
artifacts.

Use the PR template: scope/changed paths, exact checks executed, evidence
against acceptance criteria, unresolved issues/limitations, deviations.
Never paste secrets, connection strings, or tokens into issues, PRs, or logs.
