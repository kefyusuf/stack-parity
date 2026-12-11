import { describe, expect, spyOn, test } from "bun:test";
import corpusJson from "../../../packages/contracts/conformance/corpus.json" with { type: "json" };
import { createApp } from "../src/app.ts";

/**
 * Black-box HTTP conformance runner for the portable corpus (#26):
 * packages/contracts/conformance/corpus.json. Each case provisions
 * reader fixtures, serves the app on a real socket (ephemeral port),
 * and asserts exact status + body + JSON content type over fetch.
 * This complements — never replaces — the seam tests and the separate
 * fixture-persistence evidence.
 */
type FixtureProduct = { id: string; name: string };
type FixtureCustomer = { id: string; email: string; name: string };
type CorpusCase = {
  id: string;
  given: {
    fail: "products" | "productById" | "customers" | null;
    products?: FixtureProduct[];
    productsOrder?: string[];
    customersOrder?: string[];
  };
  request: { method: string; path: string; headers?: Record<string, string> };
  expect: { status: number; body: unknown };
};
type Corpus = {
  corpusVersion: number;
  fixtures: {
    customerToken: string;
    products: FixtureProduct[];
    customers: FixtureCustomer[];
  };
  cases: CorpusCase[];
};

const corpus = corpusJson as Corpus;
const FAILURE = "conformance fixture failure: postgres://user:secret@db.internal/app";

function ordered<T extends { id: string }>(fixtures: T[], order: string[] | undefined): T[] {
  if (!order) return fixtures;
  const byId = new Map(fixtures.map((row) => [row.id, row]));
  return order.map((id) => {
    const row = byId.get(id);
    if (!row) throw new Error(`corpus order references unknown id ${id}`);
    return row;
  });
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
      a < b ? -1 : a > b ? 1 : 0,
    );
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "undefined";
}

/** Returns a mismatch description, or null when bodies match exactly. */
export function diffBody(actual: unknown, expected: unknown): string | null {
  return stableStringify(actual) === stableStringify(expected)
    ? null
    : `body mismatch\n  actual:   ${stableStringify(actual)}\n  expected: ${stableStringify(expected)}`;
}

describe("conformance corpus integrity", () => {
  test("has a positive integer version and unique case ids", () => {
    expect(Number.isInteger(corpus.corpusVersion)).toBe(true);
    expect(corpus.corpusVersion).toBeGreaterThan(0);
    const ids = corpus.cases.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThan(0);
  });
});

describe("negative controls (wrong shapes/order/status cannot pass)", () => {
  test("extra field is detected", () => {
    const expected = { products: [{ id: "p-001", name: "Sample Product" }] };
    const actual = { products: [{ id: "p-001", name: "Sample Product" }], total: 1 };
    expect(diffBody(actual, expected)).not.toBeNull();
  });

  test("wrong element order is detected", () => {
    const expected = { products: [{ id: "p-001" }, { id: "p-002" }] };
    const actual = { products: [{ id: "p-002" }, { id: "p-001" }] };
    expect(diffBody(actual, expected)).not.toBeNull();
  });

  test("wrong error text is detected", () => {
    expect(diffBody({ error: "not found" }, { error: "product not found" })).not.toBeNull();
  });

  test("exact match passes", () => {
    const body = { status: "ok", contractVersion: "spike-001" };
    expect(diffBody(body, { ...body })).toBeNull();
  });
});

for (const corpusCase of corpus.cases) {
  test(`conformance ${corpusCase.id} (corpus v${corpus.corpusVersion})`, async () => {
    const products = corpusCase.given.products ?? ordered(corpus.fixtures.products, corpusCase.given.productsOrder);
    const customers = ordered(corpus.fixtures.customers, corpusCase.given.customersOrder);
    const app = createApp({
      readProducts: async () => {
        if (corpusCase.given.fail === "products") throw new Error(FAILURE);
        return products;
      },
      readProductById: async (id) => {
        if (corpusCase.given.fail === "productById") throw new Error(FAILURE);
        return corpus.fixtures.products.find((p) => p.id === id) ?? null;
      },
      readCustomers: async () => {
        if (corpusCase.given.fail === "customers") throw new Error(FAILURE);
        return customers;
      },
      customerReadToken: corpus.fixtures.customerToken,
    });

    const errorSpy = spyOn(console, "error").mockImplementation(() => {});
    const server = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: app.fetch });
    try {
      const port = server.port;
      if (port === undefined || port === null) throw new Error("ephemeral port not assigned");
      const response = await fetch(`http://127.0.0.1:${port}${corpusCase.request.path}`, {
        method: corpusCase.request.method,
        headers: corpusCase.request.headers ?? {},
      });
      expect(response.status, `status for ${corpusCase.id}`).toBe(corpusCase.expect.status);
      expect(response.headers.get("content-type") ?? "").toContain("application/json");
      const body: unknown = await response.json();
      const mismatch = diffBody(body, corpusCase.expect.body);
      if (mismatch !== null) throw new Error(`${corpusCase.id}: ${mismatch}`);
      expect(stableStringify(body)).not.toContain("secret");
    } finally {
      server.stop(true);
      errorSpy.mockRestore();
    }
  });
}
