import { createHash, timingSafeEqual } from "node:crypto";
import {
  CONTRACT_VERSION,
  type CustomersResponse,
  type HealthResponse,
  type ProductReadResponse,
} from "@stack-parity/contracts";
import { Hono } from "hono";
import { redactForLog } from "./log-safety.ts";
import type { CustomerReader, ProductByIdReader, ProductReader } from "./product-reader.ts";
import {
  unconfiguredItemReader,
  unconfiguredListReader,
} from "./product-reader.ts";

/**
 * Server-side diagnostics for failed reads (#21): the operation and the
 * error identity are logged (connection strings redacted); the client
 * only ever sees the fixed 503 body. Never log row contents here.
 */
function logReadFailure(operation: string, error: unknown): void {
  const detail =
    error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  console.error(`[public-api] ${operation} failed: ${redactForLog(detail)}`);
}

/**
 * Bearer-token check for the customer read (#19). Fail-closed: without a
 * configured token nothing is authorized. Comparison hashes both sides
 * first, so `timingSafeEqual` always sees equal-length digests and the
 * token length does not leak through timing.
 */
function isAuthorizedCustomerRead(authorization: string | undefined, expected: string | null | undefined): boolean {
  if (!expected) return false;
  if (!authorization?.startsWith("Bearer ")) return false;
  const presented = authorization.slice("Bearer ".length);
  const presentedDigest = createHash("sha256").update(presented).digest();
  const expectedDigest = createHash("sha256").update(expected).digest();
  return timingSafeEqual(presentedDigest, expectedDigest);
}

/**
 * Explicit read dependencies (B1 gate D-B1-02; B2 gate D-B2-01). The
 * Composer-managed entry binds the database-backed readers; the standalone
 * runner fails closed without them. Reader errors are never echoed to the
 * client.
 */
export type ReadDependencies = {
  readProducts: ProductReader;
  readProductById: ProductByIdReader;
  readCustomers: CustomerReader;
  /**
   * Shared bearer token for `GET /customers` (#19), sourced by the entry
   * points from the `CUSTOMER_READ_TOKEN` environment variable (never
   * from Git). Missing/empty means no caller is authorized (fail-closed).
   */
  customerReadToken?: string | null;
};

/**
 * The B0 health surface, the B1 Product list slice and the B2 read
 * deepening (product detail + customer list). Semantics per the frozen
 * contracts: a missing product is 404, a failed read is 503 — the two are
 * never conflated; a null from the detail reader is the only not-found
 * signal.
 */
export function createApp(deps: ReadDependencies) {
  const app = new Hono();

  // Liveness only (#21): 200 while the process runs, regardless of
  // database availability. Readiness is observable via the read routes
  // answering 503 (see process-handlers.ts); the frozen health body
  // deliberately does not change.
  app.get("/health", (c) => {
    const response: HealthResponse = {
      status: "ok",
      contractVersion: CONTRACT_VERSION,
    };
    return c.json(response);
  });

  app.get("/products", async (c) => {
    try {
      const items = await deps.readProducts();
      const response: ProductReadResponse = {
        products: [...items].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
      };
      return c.json(response);
    } catch (error) {
      logReadFailure("readProducts", error);
      return c.json({ error: "product read unavailable" }, 503);
    }
  });

  app.get("/products/:id", async (c) => {
    try {
      const product = await deps.readProductById(c.req.param("id"));
      if (product === null) {
        return c.json({ error: "product not found" }, 404);
      }
      return c.json(product);
    } catch (error) {
      logReadFailure("readProductById", error);
      return c.json({ error: "product read unavailable" }, 503);
    }
  });

  app.get("/customers", async (c) => {
    // Authorization precedes any database read (#19): anonymous and
    // unauthorized callers learn nothing about records or availability.
    if (!isAuthorizedCustomerRead(c.req.header("Authorization"), deps.customerReadToken)) {
      c.header("WWW-Authenticate", "Bearer");
      return c.json({ error: "unauthorized" }, 401);
    }
    try {
      const items = await deps.readCustomers();
      const response: CustomersResponse = {
        customers: [...items].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
      };
      return c.json(response);
    } catch (error) {
      logReadFailure("readCustomers", error);
      return c.json({ error: "customer read unavailable" }, 503);
    }
  });

  return app;
}

const app = createApp({
  readProducts: unconfiguredListReader("product database not configured"),
  readProductById: unconfiguredItemReader("product database not configured"),
  readCustomers: unconfiguredListReader("customer database not configured"),
  customerReadToken: process.env.CUSTOMER_READ_TOKEN ?? null,
});

export default app;
