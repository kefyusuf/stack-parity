import { describe, expect, test } from "bun:test";
import { redact } from "./seed.mjs";

describe("seed redact (#22)", () => {
  test("redacts postgres:// URLs", () => {
    const out = redact("connect failed: postgres://user:s3cret@db.internal:5432/app timed out");
    expect(out).not.toContain("s3cret");
    expect(out).not.toContain("db.internal");
    expect(out).toContain("postgres://<redacted>");
  });

  test("redacts postgresql:// URLs", () => {
    const out = redact("connect failed: postgresql://user:s3cret@db.internal:5432/app timed out");
    expect(out).not.toContain("s3cret");
    expect(out).not.toContain("db.internal");
    expect(out).toContain("postgres://<redacted>");
  });

  test("redacts the exact connection string value when present", () => {
    const secret = "postgres://user:s3cret@db.internal:5432/app";
    const out = redact(`dial ${secret} refused`, secret);
    expect(out).not.toContain(secret);
    expect(out).not.toContain("s3cret");
  });

  test("leaves ordinary messages untouched", () => {
    expect(redact("relation \"public\".\"Customer\" does not exist")).toBe(
      'relation "public"."Customer" does not exist',
    );
  });
});
