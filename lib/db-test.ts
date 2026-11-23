import { DatabaseSync } from "node:sqlite";
import type { Db } from "./db";

/** node:sqlite behind the D1 surface, for tests and local checks. */
export function testDb(schema: string): Db {
  const d = new DatabaseSync(":memory:");
  d.exec(schema);
  return {
    prepare(sql: string) {
      return {
        bind: (...args: unknown[]) => {
          const st = d.prepare(sql);
          return {
            first: async <T>() => (st.get(...(args as never[])) ?? null) as T | null,
            all: async <T>() => ({ results: st.all(...(args as never[])) as T[] }),
            run: async () => {
              const r = st.run(...(args as never[]));
              return { changes: Number(r.changes) };
            },
          };
        },
      };
    },
  };
}
