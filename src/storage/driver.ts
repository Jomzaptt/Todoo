export type SqlValue = string | number | null;

export interface SqlDriver {
  init(): Promise<void>;
  exec(sql: string): Promise<void>;
  run(sql: string, params?: SqlValue[]): Promise<void>;
  query<T = Record<string, unknown>>(sql: string, params?: SqlValue[]): Promise<T[]>;
}
