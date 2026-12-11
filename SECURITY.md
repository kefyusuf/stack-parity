# Security Policy

## Reporting a vulnerability

Please report suspected vulnerabilities privately via GitHub Security
Advisories (repository → Security → Advisories → "Report a vulnerability")
instead of opening a public issue. Include affected revision, reproduction
steps, and impact. Maintainers aim to acknowledge within a week.

Never attach credentials, connection strings, tokens, or real customer
data to a report or issue.

## Scope and posture

- The reference service serves **synthetic fixture data only** (`.test`
  addresses). Real customer data must not be loaded until the owner
  approves a data-access policy (#19); `GET /customers` already requires
  a bearer token and fails closed when none is configured.
- Supported surface: this repository's `main` branch. Demo stages are
  technical-verification environments, not production systems.
- Dependency posture and advisory dispositions are tracked in
  `docs/security/advisory-triage-2026-12-11.md` (#16) and refreshed by
  Dependabot; the coordinated Composer/ORM pins are upgraded manually
  as one verified set (#14).
