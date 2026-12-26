export type SqlValue = string | number | null;
export type SqlStatement = [sql: string, params?: SqlValue[]];

export interface SqlDriver {
  init(): Promise<void>;
  exec(sql: string): Promise<void>;
  run(sql: string, params?: SqlValue[]): Promise<void>;
  batch(statements: SqlStatement[]): Promise<void>;
  query<T = Record<string, unknown>>(sql: string, params?: SqlValue[]): Promise<T[]>;
}
