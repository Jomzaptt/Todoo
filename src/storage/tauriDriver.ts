import { invoke } from "@tauri-apps/api/core";
import type { SqlDriver, SqlValue } from "./driver";

export const isTauri = (): boolean =>
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export const createTauriDriver = (): SqlDriver => ({
  init: async () => {},
  exec: (sql) => invoke("db_exec", { sql }),
  run: (sql, params = []) => invoke("db_run", { sql, params }),
  query: <T>(sql: string, params: SqlValue[] = []) => invoke<T[]>("db_query", { sql, params }),
});
