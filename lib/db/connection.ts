import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { SCHEMA_SQL } from "./schema";
import { seedDatabase, seedAppointments } from "./seed";

/** The subset of values SQLite can bind to a parameter. */
export type SqlParam = null | number | bigint | string | Uint8Array;
export type SqlRow = Record<string, unknown>;
export type Db = DatabaseSync;

const g = globalThis as unknown as {
  __phcDb?: DatabaseSync;
  __phcInit?: Promise<void>;
  __phcMock?: boolean;
};

function assertServer() {
  if (typeof window !== "undefined") {
    throw new Error("Database can only be accessed from the server/main process");
  }
}

/**
 * SQLite coerces booleans to 0/1 but rejects `undefined` outright, so both are
 * normalised here. `undefined` becomes NULL to match the previous Postgres
 * driver's behaviour, which kept every call site free of null checks.
 */
function toParam(value: unknown): SqlParam {
  if (value === undefined || value === null) return null;
  if (typeof value === "boolean") return value ? 1 : 0;
  return value as SqlParam;
}

/** Absolute path of the database file. Override with PHC_DSS_DB_PATH. */
export function databasePath(): string {
  return process.env.PHC_DSS_DB_PATH ?? join(process.cwd(), ".data", "phc-dss.sqlite");
}

/** True when the app is running from seeded in-memory mock data. */
export function isMockDatabase(): boolean {
  return Boolean(g.__phcMock);
}

function shouldUseMockDatabase(): boolean {
  return (
    process.env.PHC_DSS_MOCK === "1" ||
    (process.env.VERCEL === "1" && !process.env.PHC_DSS_DB_PATH)
  );
}

/** Switch this process to in-memory mock data (used by the no-DB demo login). */
export function enableMockDatabase() {
  assertServer();
  g.__phcMock = true;
  if (g.__phcDb) {
    try {
      g.__phcDb.close();
    } catch {
      // already closed
    }
    g.__phcDb = undefined;
    g.__phcInit = undefined;
  }
}

export function getDb(): DatabaseSync {
  assertServer();

  if (!g.__phcDb) {
    if (g.__phcMock || shouldUseMockDatabase()) {
      g.__phcDb = new DatabaseSync(":memory:");
      g.__phcMock = true;
      g.__phcDb.exec("PRAGMA foreign_keys = ON");
      registerShutdown();
      return g.__phcDb;
    }

    const file = databasePath();
    try {
      mkdirSync(dirname(file), { recursive: true });
      const db = new DatabaseSync(file);
      // WAL survives an unclean shutdown; foreign_keys restores the referential
      // integrity the schema expects.
      db.exec("PRAGMA journal_mode = WAL");
      db.exec("PRAGMA foreign_keys = ON");
      db.exec("PRAGMA busy_timeout = 5000");
      g.__phcDb = db;
      g.__phcMock = false;
    } catch {
      // Read-only or ephemeral filesystem (e.g. serverless hosting): fall back
      // to a seeded in-memory database so the demo works without a DB file.
      g.__phcDb = new DatabaseSync(":memory:");
      g.__phcMock = true;
      g.__phcDb.exec("PRAGMA foreign_keys = ON");
    }
    registerShutdown();
  }
  return g.__phcDb;
}

let shutdownRegistered = false;

/**
 * Closes the database on shutdown so the write-ahead log is checkpointed back
 * into the single .sqlite file. Stopping the app before copying the folder is
 * what makes the copied file complete; a hard kill still recovers on reopen.
 */
function registerShutdown() {
  if (shutdownRegistered) return;
  shutdownRegistered = true;
  const close = () => {
    if (!g.__phcDb) return;
    try {
      g.__phcDb.close();
    } catch {
      // already closed
    }
    g.__phcDb = undefined;
    g.__phcInit = undefined;
  };
  // Installing a SIGINT/SIGTERM listener replaces Node's default
  // "Ctrl+C stops the program" behaviour, so the process has to be ended
  // explicitly. Without this, the first Ctrl+C would only close the database
  // and leave the server listening against a closed handle.
  const stop = () => {
    close();
    process.exit(0);
  };

  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  process.once("beforeExit", close);
}

/** Applies the schema and seed data exactly once per process (idempotent). */
export function ensureReady(): Promise<void> {
  assertServer();

  if (!g.__phcInit) {
    g.__phcInit = (async () => {
      const db = getDb();
      db.exec("BEGIN");
      try {
        db.exec(SCHEMA_SQL);
        await seedDatabase(db);
        await seedAppointments(db);
        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        // Let the next request retry rather than caching a failed initialisation.
        g.__phcInit = undefined;
        throw err;
      }
    })();
  }
  return g.__phcInit;
}

export async function query<T = SqlRow>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  await ensureReady();
  return getDb()
    .prepare(text)
    .all(...params.map(toParam)) as T[];
}

export async function queryOne<T = SqlRow>(
  text: string,
  params: unknown[] = [],
): Promise<T | undefined> {
  const rows = await query<T>(text, params);
  return rows[0];
}

export async function execute(text: string, params: unknown[] = []): Promise<void> {
  await ensureReady();
  getDb()
    .prepare(text)
    .run(...params.map(toParam));
}

export async function closeDb() {
  if (g.__phcDb) {
    g.__phcDb.close();
    g.__phcDb = undefined;
    g.__phcInit = undefined;
  }
}
