import { describe, expect, test } from "bun:test";
import { registerProcessHandlers } from "../src/process-handlers.ts";

const secret = "postgres://user:s3cret@db.internal:5432/app";

function fakeDeps() {
  const handlers = new Map<string, (arg: never) => void>();
  const logs: string[] = [];
  const exits: number[] = [];
  registerProcessHandlers({
    on: (event, handler) => {
      handlers.set(event, handler);
    },
    exit: (code) => {
      exits.push(code);
    },
    log: (...args) => {
      logs.push(args.map(String).join(" "));
    },
  });
  return { handlers, logs, exits };
}

function dispatch(
  handlers: Map<string, (arg: never) => void>,
  event: string,
  arg: unknown,
): void {
  const handler = handlers.get(event);
  if (!handler) throw new Error(`missing handler for ${event}`);
  handler(arg as never);
}

describe("registerProcessHandlers (#21)", () => {
  test("unhandled rejection is logged redacted and does not exit", () => {
    const { handlers, logs, exits } = fakeDeps();
    dispatch(handlers, "unhandledRejection", new Error(`connection reset: ${secret}`));
    expect(logs.join("\n")).toContain("unhandled rejection");
    expect(logs.join("\n")).toContain("Error:");
    expect(logs.join("\n")).not.toContain("s3cret");
    expect(logs.join("\n")).not.toContain("db.internal");
    expect(exits).toEqual([]);
  });

  test("uncaught exception is logged redacted and exits with code 1", () => {
    const { handlers, logs, exits } = fakeDeps();
    dispatch(handlers, "uncaughtException", new Error(`boom: ${secret}`));
    expect(logs.join("\n")).toContain("uncaught exception");
    expect(logs.join("\n")).not.toContain("s3cret");
    expect(logs.join("\n")).not.toContain("db.internal");
    expect(exits).toEqual([1]);
  });
});
