import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Minimal D1 surface. Tests bind a node:sqlite shim (see lib/db-test.ts) so the
 * quota logic is exercised without wrangler.
 */
export type Stmt = {
  bind: (...args: unknown[]) => {
    first: <T = Record<string, unknown>>() => Promise<T | null>;
    all: <T = Record<string, unknown>>() => Promise<{ results: T[] }>;
    run: () => Promise<{ changes: number }>;
  };
};

export type Db = { prepare: (sql: string) => Stmt };

let cached: Db | null = null;

export function db(): Db {
  if (cached) return cached;
  const env = getCloudflareContext({ async: false }).env as { DB?: Db };
  if (!env.DB) {
    throw new Error("ไม่พบฐานข้อมูล D1 (binding DB) — ตรวจ wrangler.jsonc");
  }
  cached = env.DB;
  return cached;
}
