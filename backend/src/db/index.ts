import fs from 'fs';
import path from 'path';
import { Pool, PoolClient, QueryResultRow } from 'pg';
import { PGlite } from '@electric-sql/pglite';
import { env } from '../config/env';

export interface DbQueryResult<T extends QueryResultRow = Record<string, any>> {
  rows: T[];
  rowCount: number | null;
}

export interface DbClient {
  query<T extends QueryResultRow = Record<string, any>>(
    text: string,
    params?: unknown[]
  ): Promise<DbQueryResult<T>>;
}

let pgPool: Pool | null = null;
let pgliteInstance: PGlite | null = null;
let initPromise: Promise<void> | null = null;

function getSqlDir(): string {
  return path.resolve(__dirname, '../../../database');
}

async function runSingleSqlFile(
  execFn: (sql: string) => Promise<void>,
  file: string
): Promise<void> {
  const filePath = path.join(getSqlDir(), file);
  if (fs.existsSync(filePath)) {
    const sql = fs.readFileSync(filePath, 'utf-8');
    await execFn(sql);
  }
}

async function runSqlBootstrap(execFn: (sql: string) => Promise<void>): Promise<void> {
  const files = [
    '01_schema.sql',
    '02_functions_triggers.sql',
    '03_seed.sql',
    '04_seed_vietnam_expansion.sql',
  ];
  for (const file of files) {
    await runSingleSqlFile(execFn, file);
  }
}

export async function runSqlFile(fileName: string): Promise<void> {
  await initDatabase();
  const filePath = path.join(getSqlDir(), fileName);
  if (!fs.existsSync(filePath)) {
    throw new Error(`SQL file not found: ${filePath}`);
  }
  const sql = fs.readFileSync(filePath, 'utf-8');
  if (pgPool) {
    await pgPool.query(sql);
    return;
  }
  await pgliteInstance!.exec(sql);
}

export async function initDatabase(): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    if (env.databaseUrl) {
      pgPool = new Pool({ connectionString: env.databaseUrl });
      const check = await pgPool.query(
        `SELECT to_regclass('public.users') AS tbl`
      );
      if (!check.rows[0]?.tbl) {
        await runSqlBootstrap(async (sql) => {
          await pgPool!.query(sql);
        });
      } else {
        const seeded = await pgPool.query<{ ok: boolean }>(
          `SELECT EXISTS (SELECT 1 FROM audit_logs WHERE action = 'NATIONAL_SCALE_SEEDED') AS ok`
        );
        if (!seeded.rows[0]?.ok) {
          await runSingleSqlFile(async (sql) => {
            await pgPool!.query(sql);
          }, '04_seed_vietnam_expansion.sql');
        }
      }
      return;
    }

    const useMemory = env.nodeEnv === 'test' || env.pgDataDir === 'memory://';
    if (!useMemory) {
      fs.mkdirSync(env.pgDataDir, { recursive: true });
    }
    pgliteInstance = new PGlite(useMemory ? 'memory://' : env.pgDataDir);
    await pgliteInstance.waitReady;

    const check = await pgliteInstance.query<{ tbl: string | null }>(
      `SELECT to_regclass('public.users') AS tbl`
    );
    if (!check.rows[0]?.tbl) {
      await runSqlBootstrap(async (sql) => {
        await pgliteInstance!.exec(sql);
      });
    } else {
      const seeded = await pgliteInstance.query<{ ok: boolean }>(
        `SELECT EXISTS (SELECT 1 FROM audit_logs WHERE action = 'NATIONAL_SCALE_SEEDED') AS ok`
      );
      if (!seeded.rows[0]?.ok) {
        await runSingleSqlFile(async (sql) => {
          await pgliteInstance!.exec(sql);
        }, '04_seed_vietnam_expansion.sql');
      }
    }
  })();

  return initPromise;
}

export async function query<T extends QueryResultRow = Record<string, any>>(
  text: string,
  params: unknown[] = []
): Promise<DbQueryResult<T>> {
  await initDatabase();
  if (pgPool) {
    const res = await pgPool.query<T>(text, params);
    return { rows: res.rows, rowCount: res.rowCount };
  }
  const res = await pgliteInstance!.query<T>(text, params);
  return { rows: res.rows, rowCount: res.affectedRows ?? res.rows.length };
}

export async function withTransaction<T>(
  fn: (client: DbClient) => Promise<T>
): Promise<T> {
  await initDatabase();

  if (pgPool) {
    const client: PoolClient = await pgPool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn({
        async query<R extends QueryResultRow = Record<string, any>>(
          text: string,
          params: unknown[] = []
        ) {
          const r = await client.query<R>(text, params);
          return { rows: r.rows, rowCount: r.rowCount };
        },
      });
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  return pgliteInstance!.transaction(async (tx) => {
    return fn({
      async query<R extends QueryResultRow = Record<string, any>>(
        text: string,
        params: unknown[] = []
      ) {
        const r = await tx.query<R>(text, params);
        return { rows: r.rows, rowCount: r.affectedRows ?? r.rows.length };
      },
    });
  });
}

export async function resetTestDatabase(): Promise<void> {
  if (pgliteInstance) {
    await pgliteInstance.close();
    pgliteInstance = null;
    initPromise = null;
  }
  if (pgPool) {
    await pgPool.end();
    pgPool = null;
    initPromise = null;
  }
}
