#!/usr/bin/env node
// Guarded deployment entry point (#18).
//
// Usage: pnpm compute:deploy -- --stage <stage-name>
//        node scripts/deploy.mjs --stage <stage-name> [--dry-run]
//
// The ordinary entry point NEVER deploys without an explicit stage, and it
// refuses the protected `spike-001` stage (the live SPIKE-001 stage stays
// untouched; the B2 cumulative migration also assumes an empty database).
// A real deployment still requires the separate per-milestone cloud
// approval (B1-AC-06 pattern) — this guard only enforces target selection
// before any cloud action can start. `--dry-run` prints the command that
// would run and exits without spawning anything (offline verification).
import { spawn } from "node:child_process";
import { pathToFileURL } from "node:url";

export const PROTECTED_STAGES = ["spike-001"];

/** Resolves the `--stage` value from argv (`--stage x` or `--stage=x`). */
export function resolveStage(argv) {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--stage") return argv[i + 1] ?? null;
    if (arg.startsWith("--stage=")) return arg.slice("--stage=".length) || null;
  }
  return null;
}

export function deployCommand(stage) {
  return ["pnpm", "exec", "prisma", "deploy", "module.ts", "--stage", stage];
}

/**
 * Runs the guard. `spawnCommand` is injectable so tests can stub the cloud
 * action and prove that refused targets never reach it.
 * Returns the intended process exit code.
 */
export async function runDeploy(argv, { spawnCommand, log = console.log, errorLog = console.error } = {}) {
  const stage = resolveStage(argv);
  if (!stage) {
    errorLog("deploy: an explicit stage is required, e.g. pnpm compute:deploy -- --stage <stage-name>");
    errorLog("deploy: refusing to deploy anywhere without one (no cloud action taken).");
    return 2;
  }
  if (PROTECTED_STAGES.includes(stage)) {
    errorLog(`deploy: stage "${stage}" is protected and must not be deployed to by this entry point.`);
    errorLog("deploy: pick a disposable stage instead (separate cloud approval still required).");
    return 2;
  }

  const command = deployCommand(stage);
  const printable = command.join(" ");
  if (argv.includes("--dry-run")) {
    log(`deploy (dry-run): would run: ${printable}`);
    return 0;
  }

  log(`deploy: running: ${printable}`);
  const run =
    spawnCommand ??
    ((cmd, args) =>
      new Promise((resolve) => {
        const child = spawn(cmd, args, { stdio: "inherit" });
        child.on("error", () => resolve(1));
        child.on("close", (code) => resolve(code ?? 1));
      }));
  return run(command[0], command.slice(1));
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  process.exitCode = await runDeploy(process.argv.slice(2));
}
