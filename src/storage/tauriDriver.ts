import { invoke } from "@tauri-apps/api/core";
import type { SqlDriver, SqlStatement, SqlValue } from "./driver";

export const isTauri = (): boolean => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export const createTauriDriver = (): SqlDriver => ({
  init: async () => {},
  exec: (sql) => invoke("db_exec", { sql }),
  run: (sql, params = []) => invoke("db_run", { sql, params }),
  batch: (statements: SqlStatement[]) =>
    invoke("db_batch", {
      statements: statements.map(([sql, params]) => ({ sql, params: params ?? [] })),
    }),
  query: <T>(sql: string, params: SqlValue[] = []) => invoke<T[]>("db_query", { sql, params }),
});
