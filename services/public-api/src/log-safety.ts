/**
 * Redacts connection strings from server-side log lines (#21). Logs must
 * identify the failed operation without carrying credentials or customer
 * data; client responses never include error details at all.
 */
export function redactForLog(message: unknown): string {
  return String(message).replace(/postgres(?:ql)?:\/\/[^\s"']+/g, "postgres://<redacted>");
}
