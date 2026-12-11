import { describe, expect, test } from "bun:test";
import { deployCommand, resolveStage, runDeploy } from "./deploy.mjs";

// Offline stub: records invocations instead of touching any cloud API.
function stubSpawn() {
  const calls = [];
  return {
    calls,
    spawnCommand: async (cmd, args) => {
      calls.push([cmd, ...args]);
      return 0;
    },
  };
}

describe("resolveStage", () => {
  test("reads --stage <value>", () => {
    expect(resolveStage(["--stage", "b2-read-deepening"])).toBe("b2-read-deepening");
  });
  test("reads --stage=<value>", () => {
    expect(resolveStage(["--stage=b2-read-deepening"])).toBe("b2-read-deepening");
  });
  test("returns null when no stage is given", () => {
    expect(resolveStage([])).toBeNull();
    expect(resolveStage(["--dry-run"])).toBeNull();
    expect(resolveStage(["--stage"])).toBeNull();
    expect(resolveStage(["--stage="])).toBeNull();
  });
});

describe("runDeploy guard (#18)", () => {
  test("missing stage stops before any spawn", async () => {
    const { calls, spawnCommand } = stubSpawn();
    const code = await runDeploy([], { spawnCommand, log: () => {}, errorLog: () => {} });
    expect(code).toBe(2);
    expect(calls).toEqual([]);
  });

  test("protected spike-001 stage is refused before any spawn", async () => {
    const { calls, spawnCommand } = stubSpawn();
    const code = await runDeploy(["--stage", "spike-001"], {
      spawnCommand,
      log: () => {},
      errorLog: () => {},
    });
    expect(code).toBe(2);
    expect(calls).toEqual([]);
  });

  test("dry-run reports the command without spawning", async () => {
    const { calls, spawnCommand } = stubSpawn();
    const lines = [];
    const code = await runDeploy(["--stage", "b2-read-deepening", "--dry-run"], {
      spawnCommand,
      log: (line) => lines.push(line),
      errorLog: () => {},
    });
    expect(code).toBe(0);
    expect(calls).toEqual([]);
    expect(lines.join("\n")).toContain(deployCommand("b2-read-deepening").join(" "));
  });

  test("valid stage spawns exactly one deploy command with that stage", async () => {
    const { calls, spawnCommand } = stubSpawn();
    const code = await runDeploy(["--stage", "b2-read-deepening"], {
      spawnCommand,
      log: () => {},
      errorLog: () => {},
    });
    expect(code).toBe(0);
    expect(calls).toEqual([deployCommand("b2-read-deepening")]);
    expect(calls[0]).not.toContain("spike-001");
  });
});
