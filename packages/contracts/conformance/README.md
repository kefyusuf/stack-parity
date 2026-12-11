# HTTP Conformance Corpus (#26)

A portable, framework-neutral behavior corpus for the four current read
endpoints of `@stack-parity/public-api`. Another stack (or a deployed
artifact) proves parity by satisfying these cases over real HTTP —
not by sharing TypeScript types, which carry no runtime guarantees.

## Identity and revisions

- **Corpus identity** = `corpusVersion` in `corpus.json` + the exact
  case expectations. Bump `corpusVersion` on any semantic change.
- Distinct from the frozen `/health` body value `contractVersion:
  "spike-001"` (unchanged by this corpus) and from the Prisma ORM
  data-contract `storageHash` (a different contract, in
  `services/public-api/contract.json`).
- An implementer claiming conformance records: corpusVersion,
  implementation revision, runtime/environment, and which cases were
  qualified. Shared data-model compatibility is not HTTP parity.

## Semantics encoded

Exact status + body (no extra fields tolerated) and a JSON
`Content-Type` for every case: health liveness (including with the
database down), product list (ordered, empty, unavailable), product
detail (known bare resource, unknown 404, unavailable 503 — never
conflated), customers (authorized ordered list, anonymous/wrong-token
401, authorized unavailable 503).

## Identifier and ordering boundary

Ids are opaque strings. The conformance set uses ASCII fixture ids
matching `[a-z0-9][a-z0-9-]*`. Collection order is ascending id by
UTF-16 code-unit comparison (the current implementation's string `<`).
Path segments are percent-decoded before reader lookup, so consumers
must percent-encode reserved characters in ids. There is deliberately
no id-format validation: any non-matching id is `404`.

## Running it

The reference runner is a black-box HTTP test (real socket, not
injection):

```bash
pnpm --filter @stack-parity/public-api test   # includes conformance.test.ts
```

It includes negative controls proving wrong shapes, wrong order, and
wrong status cannot pass. Seam tests (`products.test.ts`) remain in
place; fixture-persistence evidence is separate (seed/database gates).

A second implementation needs only the cases for the routes it serves;
the corpus is the gate for selecting one (#26), under the existing
HOLD/rejected-technology decisions.
