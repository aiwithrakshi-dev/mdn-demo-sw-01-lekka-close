// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { sql } from "drizzle-orm";
import mysql from "mysql2";
import { getDb } from "../db";
import { readFile } from "node:fs/promises";
import path from "node:path";

export type Row = Record<string, any>;
let schemaReady: Promise<void> | undefined;

export async function query<T extends Row = Row>(statement: string, params: any[] = []): Promise<T[]> {
  const db = await getDb();
  if (!db) throw new Error("Managed database is unavailable");
  const result = await db.execute(sql.raw(mysql.format(statement, params)));
  const raw = result as unknown;
  if (Array.isArray(raw)) {
    if (raw.length === 2 && Array.isArray(raw[0])) return raw[0] as T[];
    return raw as T[];
  }
  return [];
}

export async function run(statement: string, params: any[] = []): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Managed database is unavailable");
  await db.execute(sql.raw(mysql.format(statement, params)));
}

/** Applies only the additive Lekka migration; never drops or rewrites starter tables. */
export async function migrate(): Promise<void> {
  if (!schemaReady) schemaReady = (async () => {
    const db = await getDb();
    if (!db) throw new Error("DATABASE_URL is required; Lekka Close does not support in-memory storage");
    const file = path.resolve(process.cwd(), "drizzle/0001_lekka_close.sql");
    const migration = await readFile(file, "utf8");
    for (const statement of migration.split(";").map(s => s.trim()).filter(Boolean)) await run(statement);
    // CREATE IF NOT EXISTS does not upgrade tables initialized by an earlier seed.
    // This additive migration is guarded using schema metadata, not business-row counts.
    const blobColumn = await query("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='lc_documents' AND COLUMN_NAME='content_blob'");
    if (blobColumn.length === 0) {
      const upgrade = await readFile(path.resolve(process.cwd(), "drizzle/0002_private_document_bytes.sql"), "utf8");
      await run(upgrade.trim().replace(/;$/, ""));
    }
  })();
  return schemaReady;
}

export function resetMigrationForTests() { schemaReady = undefined; }
