import type { CustomerReadItem, ProductReadItem } from "@stack-parity/contracts";
import { createApp } from "./app.ts";
import { registerProcessHandlers } from "./process-handlers.ts";
import type { CustomerReader, ProductByIdReader, ProductReader } from "./product-reader.ts";
import service from "./service.ts";

// Composer-managed entrypoint: the compute binding injects the database
// URL and typed client at hydrate (no-globals) — nothing here reads a
// connection string. Process-level failures are narrowed per #21 (see
// process-handlers.ts): stray driver rejections are logged, uncaught
// exceptions exit for a clean supervisor restart.
registerProcessHandlers();

const { db } = await service.load();
const port = service.port();

const readProducts: ProductReader = async () => {
  const rows = await db.client.orm.public.Product.all();
  const items: ProductReadItem[] = rows.map((row) => ({ id: row.id, name: row.name }));
  return items;
};

// Keyed lookup (#20, enabled by the coordinated ORM upgrade in #14): the
// current typed client exposes `where(...)` filters, so the detail read
// asks the database for the one requested row instead of materializing
// the whole table. `first()` yields null when nothing matches, which the
// route maps to 404; a thrown error still means 503. Collection reads
// remain `.all()`-bounded by the accepted fixture-scale datasets until a
// pagination contract is separately approved (#20).
const readProductById: ProductByIdReader = async (id) => {
  const row = await db.client.orm.public.Product.where({ id }).first();
  return row ? { id: row.id, name: row.name } : null;
};

const readCustomers: CustomerReader = async () => {
  const rows = await db.client.orm.public.Customer.all();
  const items: CustomerReadItem[] = rows.map((row) => ({
    id: row.id,
    email: row.email,
    name: row.name,
  }));
  return items;
};

// Customer reads require the bearer token from the environment (#19).
// Provisioning the secret is an operator step per environment; it never
// enters Git. Unset means fail-closed (every caller gets 401).
const customerReadToken = process.env.CUSTOMER_READ_TOKEN ?? null;
if (!customerReadToken) {
  console.error(
    "[public-api] CUSTOMER_READ_TOKEN is not set; GET /customers will answer 401 to every caller",
  );
}

Bun.serve({
  port,
  hostname: "0.0.0.0",
  fetch: createApp({ readProducts, readProductById, readCustomers, customerReadToken }).fetch,
});
