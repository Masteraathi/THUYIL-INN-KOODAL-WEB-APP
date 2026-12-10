import { Pool, PoolClient } from "pg";
import type { SeedDatabaseState } from "@/lib/seed-data";

const globalForPg = globalThis as unknown as {
  __hostelPgPool?: Pool;
  __hostelPgSchemaReady?: Promise<void>;
};

export function getPgPool(): Pool | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (!globalForPg.__hostelPgPool) {
    const needsSsl =
      process.env.PG_SSL === "true" ||
      url.includes("sslmode=require") ||
      url.includes(".render.com");
    globalForPg.__hostelPgPool = new Pool({
      connectionString: url,
      max: 10,
      idleTimeoutMillis: 30000,
      ...(needsSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    });
  }
  return globalForPg.__hostelPgPool;
}

export function isPgConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

/**
 * Ensures lightweight persistent state + lock coordination table exists in PostgreSQL
 * so Web (Next.js) and Mobile (Flutter) always share the exact same database server state.
 */
export async function ensurePgRuntimeSchema(pool: Pool): Promise<void> {
  if (!globalForPg.__hostelPgSchemaReady) {
    globalForPg.__hostelPgSchemaReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS hostel_runtime_state (
          id TEXT PRIMARY KEY,
          state_json JSONB NOT NULL,
          passcodes_json JSONB NOT NULL,
          version BIGINT NOT NULL DEFAULT 1,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    })();
  }
  return globalForPg.__hostelPgSchemaReady;
}

export async function loadPgRuntimeSnapshot(): Promise<{
  state: SeedDatabaseState;
  passcodes: Record<string, string>;
} | null> {
  const pool = getPgPool();
  if (!pool) return null;
  await ensurePgRuntimeSchema(pool);
  const res = await pool.query<{
    state_json: SeedDatabaseState;
    passcodes_json: Record<string, string>;
  }>(`SELECT state_json, passcodes_json FROM hostel_runtime_state WHERE id = 'primary' LIMIT 1`);
  if (res.rows.length === 0) return null;
  return {
    state: res.rows[0].state_json,
    passcodes: res.rows[0].passcodes_json || {},
  };
}

export async function savePgRuntimeSnapshot(
  state: SeedDatabaseState,
  passcodes: Record<string, string>
): Promise<void> {
  const pool = getPgPool();
  if (!pool) return;
  await ensurePgRuntimeSchema(pool);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // Transaction-level advisory lock guarantees atomic persistence across concurrent web/mobile workers
    await client.query("SELECT pg_advisory_xact_lock(9021077)");
    await client.query(
      `INSERT INTO hostel_runtime_state (id, state_json, passcodes_json, version, updated_at)
       VALUES ('primary', $1::jsonb, $2::jsonb, 1, NOW())
       ON CONFLICT (id) DO UPDATE SET
         state_json = EXCLUDED.state_json,
         passcodes_json = EXCLUDED.passcodes_json,
         version = hostel_runtime_state.version + 1,
         updated_at = NOW()`,
      [JSON.stringify(state), JSON.stringify(passcodes)]
    );
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function checkPgHealth(): Promise<{
  configured: boolean;
  connected: boolean;
  engine: "postgresql" | "in-memory";
  error?: string;
}> {
  const pool = getPgPool();
  if (!pool) {
    return { configured: false, connected: true, engine: "in-memory" };
  }
  try {
    await ensurePgRuntimeSchema(pool);
    await pool.query("SELECT 1");
    return { configured: true, connected: true, engine: "postgresql" };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      engine: "postgresql",
      error: err instanceof Error ? err.message : "Database ping failed",
    };
  }
}

/**
 * Runs a callback inside a PostgreSQL transaction with row-level locking support.
 * Used when DATABASE_URL is configured; otherwise the in-process serialized store runs.
 */
export async function withPgTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const pool = getPgPool();
  if (!pool) {
    throw new Error("PostgreSQL DATABASE_URL is not configured");
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
