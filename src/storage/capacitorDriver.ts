import { Capacitor } from "@capacitor/core";
import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from "@capacitor-community/sqlite";
import type { SqlDriver, SqlValue } from "./driver";

export const isCapacitorNative = (): boolean => Capacitor.isNativePlatform();

export const createCapacitorDriver = (): SqlDriver => {
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  let conn: SQLiteDBConnection | null = null;

  const getConn = async (): Promise<SQLiteDBConnection> => {
    if (conn) return conn;
    const consistency = await sqlite.checkConnectionsConsistency();
    const existing = (await sqlite.isConnection("todoo", false)).result;
    conn =
      consistency.result && existing
        ? await sqlite.retrieveConnection("todoo", false)
        : await sqlite.createConnection("todoo", false, "no-encryption", 1, false);
    await conn.open();
    return conn;
  };

  return {
    init: async () => {
      await getConn();
    },
    exec: async (sql) => {
      const db = await getConn();
      await db.execute(sql);
    },
    run: async (sql, params = []) => {
      const db = await getConn();
      await db.run(sql, params);
    },
    query: async <T>(sql: string, params: SqlValue[] = []) => {
      const db = await getConn();
      const res = await db.query(sql, params);
      return (res.values ?? []) as T[];
    },
  };
};
