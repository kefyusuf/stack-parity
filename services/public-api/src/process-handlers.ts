import { redactForLog } from "./log-safety.ts";

export type ProcessHandlerDeps = {
  on: (event: "unhandledRejection" | "uncaughtException", handler: (arg: never) => void) => void;
  exit: (code: number) => void;
  log: (...args: unknown[]) => void;
};

const defaultDeps: ProcessHandlerDeps = {
  on: (event, handler) => {
    process.on(event, handler as never);
  },
  exit: (code) => process.exit(code),
  log: (...args) => console.error(...args),
};

/**
 * Process-level error handling (#21), narrowed from the original
 * log-and-continue guard:
 *
 * - `unhandledRejection`: logged (redacted) and swallowed. Idle database
 *   connection drops from Prisma Postgres surface as stray rejections
 *   outside request handling; crashing on those caused the restart loop
 *   seen in the B1 runtime probe. Per-request read failures never reach
 *   here — the routes catch them and answer 503.
 * - `uncaughtException`: logged (redacted), then the process exits with
 *   code 1. After an uncaught exception the process state is undefined
 *   (Node.js guidance); continuing risks silent corruption, so the
 *   supervisor restarts a clean process instead.
 *
 * Note: `/health` is a liveness signal only. It stays `200 ok` while the
 * process runs, even when the database is unavailable (reads then answer
 * 503); operators distinguish the two states from the read endpoints and
 * the redacted failure logs below, without any credential material.
 */
export function registerProcessHandlers(deps: ProcessHandlerDeps = defaultDeps): void {
  deps.on("unhandledRejection", ((reason: unknown) => {
    deps.log(
      "[public-api] unhandled rejection:",
      redactForLog(reason instanceof Error ? `${reason.name}: ${reason.message}` : reason),
    );
  }) as never);
  deps.on("uncaughtException", ((err: Error) => {
    deps.log("[public-api] uncaught exception:", redactForLog(`${err.name}: ${err.message}`));
    deps.exit(1);
  }) as never);
}
