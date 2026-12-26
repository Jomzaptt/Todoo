import { Capacitor } from "@capacitor/core";
import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from "@capacitor-community/sqlite";
import type { SqlDriver, SqlStatement, SqlValue } from "./driver";

export const isCapacitorNative = (): boolean => Capacitor.isNativePlatform();

export const createCapacitorDriver = (): SqlDriver => {
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  let connPromise: Promise<SQLiteDBConnection> | null = null;

  const getConn = (): Promise<SQLiteDBConnection> => {
    if (connPromise) return connPromise;
    connPromise = (async () => {
      const consistency = await sqlite.checkConnectionsConsistency();
      const existing = (await sqlite.isConnection("todoo", false)).result;
      const conn =
        consistency.result && existing
          ? await sqlite.retrieveConnection("todoo", false)
          : await sqlite.createConnection("todoo", false, "no-encryption", 1, false);
      await conn.open();
      // SQLite ignores PRAGMA foreign_keys inside a transaction
      await conn.execute("PRAGMA foreign_keys = ON;", false);
      return conn;
    })().catch((err) => {
      connPromise = null;
      throw err;
    });
    return connPromise;
  };

  return {
    init: async () => {
      await getConn();
    },
    exec: async (sql) => {
      await (await getConn()).execute(sql);
    },
    run: async (sql, params = []) => {
      await (await getConn()).run(sql, params);
    },
    batch: async (statements: SqlStatement[]) => {
      if (statements.length === 0) return;
      await (await getConn()).executeSet(
        statements.map(([statement, values]) => ({ statement, values: values ?? [] })),
        true
      );
    },
    query: async <T>(sql: string, params: SqlValue[] = []) => {
      const res = await (await getConn()).query(sql, params);
      return (res.values ?? []) as T[];
    },
  };
};
