#!/usr/bin/env node
import { pathToFileURL } from "node:url";
// Deterministic, idempotent seed for the Product and Customer tables
// (B1 + B2; D-B1-03 approved mechanism, extended by D-B2-02; atomicity and
// log hygiene per #22).
//
// Usage: DATABASE_URL=<connection string> node scripts/seed.mjs
// (or: pnpm --filter @stack-parity/public-api seed)
//
// Guarantees:
// - Both fixture writes commit atomically: a failure rolls the whole seed
//   back, leaving neither partial change behind. Safe to re-run.
// - Output reports counts only. Rows are never enumerated, so unrelated
//   customer names/emails and the connection string never reach the logs.
// - Error output redacts connection strings in both `postgres://` and
//   `postgresql://` spellings (and the exact DATABASE_URL value, if present).
import { Client } from "pg";

const PRODUCTS = [{ id: "p-001", name: "Sample Product" }];

const CUSTOMERS = [
  { id: "c-001", email: "customer-001@stack-parity.test", name: "Sample Customer" },
];

/** Redacts connection strings (both spellings) and an exact secret value. */
export function redact(message, secret) {
  let out = String(message).replace(/postgres(?:ql)?:\/\/[^\s"']+/g, "postgres://<redacted>");
  if (secret) out = out.split(secret).join("<redacted>");
  return out;
}

async function runSeed(connectionString) {
  const client = new Client({ connectionString });
  try {
    await client.connect();
    await client.query("BEGIN");
    try {
      for (const row of PRODUCTS) {
        await client.query(
          'INSERT INTO "public"."Product" (id, name) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name',
          [row.id, row.name],
        );
      }
      for (const row of CUSTOMERS) {
        await client.query(
          'INSERT INTO "public"."Customer" (id, email, name) VALUES ($1, $2, $3) ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, name = EXCLUDED.name',
          [row.id, row.email, row.name],
        );
      }
      const productCount = await client.query('SELECT count(*)::int AS n FROM "public"."Product"');
      const customerCount = await client.query('SELECT count(*)::int AS n FROM "public"."Customer"');
      await client.query("COMMIT");
      console.log(
        `seed: ${PRODUCTS.length} product fixture row(s) ensured; table now holds ${productCount.rows[0].n} row(s)`,
      );
      console.log(
        `seed: ${CUSTOMERS.length} customer fixture row(s) ensured; table now holds ${customerCount.rows[0].n} row(s)`,
      );
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    }
  } finally {
    await client.end().catch(() => {});
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("seed: DATABASE_URL is required (connection string stays outside Git)");
    process.exit(1);
  }
  try {
    await runSeed(connectionString);
  } catch (error) {
    console.error(`seed failed: ${redact(error?.message ?? error, connectionString)}`);
    process.exit(1);
  }
}
