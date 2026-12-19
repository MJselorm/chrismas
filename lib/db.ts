import { attachDatabasePool } from "@vercel/functions";
import { Pool, types, type PoolClient, type QueryResultRow } from "pg";

types.setTypeParser(1114, (value) => value);
types.setTypeParser(1184, (value) => value);

type Queryable = Pick<Pool, "query"> | Pick<PoolClient, "query">;

export type DbStatement = {
  all<T extends QueryResultRow = QueryResultRow>(
    ...values: unknown[]
  ): Promise<T[]>;
  get<T extends QueryResultRow = QueryResultRow>(
    ...values: unknown[]
  ): Promise<T | undefined>;
  run(...values: unknown[]): Promise<{ changes: number }>;
};

export type Db = {
  prepare(sql: string): DbStatement;
};

declare global {
  var __cwbPool: Pool | undefined;
}

function toPostgresPlaceholders(sql: string): string {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

function createDb(queryable: Queryable): Db {
  return {
    prepare(sql) {
      const statement = toPostgresPlaceholders(sql);
      return {
        async all<T extends QueryResultRow = QueryResultRow>(
          ...values: unknown[]
        ): Promise<T[]> {
          const result = await queryable.query<T>(statement, values);
          return result.rows;
        },
        async get<T extends QueryResultRow = QueryResultRow>(
          ...values: unknown[]
        ): Promise<T | undefined> {
          const result = await queryable.query<T>(statement, values);
          return result.rows[0] as T | undefined;
        },
        async run(...values: unknown[]): Promise<{ changes: number }> {
          const result = await queryable.query(statement, values);
          return { changes: result.rowCount ?? 0 };
        },
      };
    },
  };
}

export function getDb(): Db {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to connect to Neon Postgres.");
  }

  if (!global.__cwbPool) {
    const pool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 5_000,
      connectionTimeoutMillis: 10_000,
    });

    if (process.env.VERCEL) {
      attachDatabasePool(pool);
    }

    global.__cwbPool = pool;
  }

  return createDb(global.__cwbPool);
}

export async function withTransaction<T>(
  callback: (db: Db) => Promise<T>,
): Promise<T> {
  getDb();
  const pool = global.__cwbPool;
  if (!pool) {
    throw new Error("Postgres connection pool was not initialized.");
  }
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await callback(createDb(client));
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      throw new AggregateError(
        [error, rollbackError],
        "Database transaction failed and could not be rolled back.",
      );
    }
    throw error;
  } finally {
    client.release();
  }
}
