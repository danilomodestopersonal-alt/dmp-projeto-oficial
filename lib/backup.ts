import { randomUUID } from "node:crypto";
import { isSensitiveId, backupExcludedId, backupChecksum as checksum } from "@/lib/backup-policy.cjs";
import { validRoster } from "@/lib/students/validate.cjs";
import { pool } from "@/lib/db";
import type {PoolClient} from 'pg';

export const BACKUP_FORMAT = "dmp-full-backup" as const;
export const BACKUP_VERSION = 1 as const;

export type BackupKind = "MANUAL" | "AUTO" | "PRE_RESTORE";

export type BackupRow = {
  id: string;
  payload: unknown;
  updatedAt: string | null;
};

export type BackupEnvelope = {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  createdAt: string;
  appVersion: "4.7.2";
  kind: BackupKind;
  rowCount: number;
  rows: BackupRow[];
  excludedIds: string[];
  checksum: string;
};

export async function ensureBackupTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS dmp_backups (
      id TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      payload JSONB NOT NULL,
      checksum TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query(`CREATE INDEX IF NOT EXISTS dmp_backups_created_at_idx ON dmp_backups (created_at DESC)`);
}

export async function buildBackup(kind: BackupKind, client:Pick<PoolClient,'query'>=pool): Promise<BackupEnvelope> {
  const result = await client.query("SELECT id, payload, updated_at FROM dmp_data ORDER BY id");
  const excludedIds: string[] = [];
  const rows: BackupRow[] = [];

  for (const row of result.rows) {
    const id = String(row.id);
    if (isSensitiveId(id)) {
      if (!excludedIds.includes(backupExcludedId(id))) excludedIds.push(backupExcludedId(id));
      continue;
    }
    rows.push({
      id,
      payload: row.payload,
      updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null,
    });
  }

  const base: Omit<BackupEnvelope, "checksum"> = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    createdAt: new Date().toISOString(),
    appVersion: "4.7.2",
    kind,
    rowCount: rows.length,
    rows,
    excludedIds,
  };

  return { ...base, checksum: checksum(base) };
}

export function validateBackup(input: unknown): BackupEnvelope {
  if (!input || typeof input !== "object") throw new Error("Arquivo de backup inválido.");
  const envelope = input as BackupEnvelope;
  if (envelope.format !== BACKUP_FORMAT || envelope.version !== BACKUP_VERSION) {
    throw new Error("Formato de backup não reconhecido.");
  }
  if (!Array.isArray(envelope.rows) || !Array.isArray(envelope.excludedIds) ||
      envelope.rowCount !== envelope.rows.length || !envelope.rows.length ||
      !["MANUAL","AUTO","PRE_RESTORE"].includes(envelope.kind) ||
      !Number.isFinite(Date.parse(envelope.createdAt)) ||
      !envelope.excludedIds.every(id=>typeof id==="string" && id.trim())) {
    throw new Error("Backup incompleto ou com metadados inválidos.");
  }
  const seen = new Set<string>();
  for (const row of envelope.rows) {
    if (!row || typeof row !== "object" || typeof row.id !== "string" ||
        !row.id.trim() || row.id !== row.id.trim() || seen.has(row.id) ||
        !("payload" in row) || row.payload === undefined ||
        !(row.updatedAt === null || typeof row.updatedAt === "string" && Number.isFinite(Date.parse(row.updatedAt)))) {
      throw new Error("Backup contém registro inválido ou duplicado.");
    }
    seen.add(row.id);
  }
  const { checksum: received, ...base } = envelope;
  if (!received || received !== checksum(base)) throw new Error("Checksum do backup não confere. O arquivo pode estar corrompido.");
  // Verify the original legacy checksum BEFORE removing sensitive blocks.
  // Historical copies remain intact in storage. Export and restore never expose or write auth state.
  const rows = envelope.rows.filter(row=>!isSensitiveId(row.id));
  if (!rows.length) throw new Error("Backup não contém dados restauráveis.");
  for (const row of rows) {
    if (row.id === "students" && !validRoster(row.payload)) throw new Error("Cadastro de alunos inválido no backup.");
  }
  const excludedIds=[...new Set([...envelope.excludedIds,...envelope.rows.filter(row=>isSensitiveId(row.id)).map(row=>row.id)].map(backupExcludedId))];
  if (rows.length === envelope.rows.length && JSON.stringify(excludedIds)===JSON.stringify(envelope.excludedIds)) return envelope;
  const safe = {...base, rows, rowCount:rows.length, excludedIds};
  return {...safe, checksum:checksum(safe)};
}

function backupId(kind: BackupKind) {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  return `backup-${kind.toLowerCase()}-${stamp}-${randomUUID()}`;
}

async function storeEnvelope(kind: BackupKind, client:Pick<PoolClient,"query">) {
  const envelope = await buildBackup(kind, client);
  const id = backupId(kind);
  await client.query(
    `INSERT INTO dmp_backups (id, kind, payload, checksum, created_at)
     VALUES ($1, $2, $3, $4, $5)`,
    [id, kind, JSON.stringify(envelope), envelope.checksum, envelope.createdAt]
  );
  return { id, envelope };
}
export async function createStoredBackup(kind: BackupKind) {
  await ensureBackupTable();
  const created = await storeEnvelope(kind,pool);
  if (kind === "AUTO") {
    await pool.query(`DELETE FROM dmp_backups WHERE kind = 'AUTO' AND created_at < NOW() - INTERVAL '45 days'`);
  }
  return created;
}

export async function listBackups(limit = 30) {
  await ensureBackupTable();
  const result = await pool.query(
    `SELECT id, kind, created_at, checksum, octet_length(payload::text) AS size_bytes,
            COALESCE(jsonb_array_length(payload->'rows'), 0) AS row_count
     FROM dmp_backups
     ORDER BY created_at DESC
     LIMIT $1`,
    [Math.max(1, Math.min(100, limit))]
  );
  return result.rows.map(row => ({
    id: row.id as string,
    kind: row.kind as BackupKind,
    createdAt: new Date(row.created_at).toISOString(),
    checksum: row.checksum as string,
    sizeBytes: Number(row.size_bytes || 0),
    rowCount: Number(row.row_count || 0),
  }));
}

export async function getStoredBackup(id: string): Promise<BackupEnvelope | null> {
  await ensureBackupTable();
  const result = await pool.query("SELECT payload, checksum FROM dmp_backups WHERE id = $1", [id]);
  if (!result.rows[0]) return null;
  if (result.rows[0].checksum !== result.rows[0].payload?.checksum) throw new Error("Checksum armazenado não confere.");
  return validateBackup(result.rows[0].payload);
}

export async function maybeCreateDailyBackup() {
  await ensureBackupTable();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(6502, 2)");
    const result = await client.query(`SELECT created_at FROM dmp_backups WHERE kind = 'AUTO' ORDER BY created_at DESC LIMIT 1`);
    const last = result.rows[0]?.created_at ? new Date(result.rows[0].created_at).getTime() : 0;
    if (last && Date.now() - last < 20 * 60 * 60 * 1000) {
      await client.query("COMMIT");
      return { created: false as const };
    }
    const created = await storeEnvelope("AUTO",client);
    await client.query(`DELETE FROM dmp_backups WHERE kind = 'AUTO' AND created_at < NOW() - INTERVAL '45 days'`);
    await client.query("COMMIT");
    return { created: true as const, id: created.id, createdAt: created.envelope.createdAt };
  } catch(error) {
    await client.query("ROLLBACK").catch(()=>{});
    throw error;
  } finally { client.release(); }
}

export function validateRestore(input: unknown) {
  const envelope = validateBackup(input);
  // Validate major module containers; historical optional fields remain optional.
  const required: Record<string,string[]> = {
    kids_v1:["classes","lessons"],
    finance_v1:["personalInvoices","dsKids","expenses","extraExpenses"],
    performance_v1:["activities","goals","assessments","records"],
  };
  for (const row of envelope.rows) {
    const keys=required[row.id];
    if (keys && (!row.payload || typeof row.payload!=="object" || Array.isArray(row.payload) ||
      keys.some(key=>!Array.isArray((row.payload as Record<string,unknown>)[key])))) {
      throw new Error("Estrutura de módulo inválida no backup.");
    }
  }
  return envelope;
}

export async function restoreBackup(envelopeInput: unknown) {
  const envelope = validateRestore(envelopeInput);
  await ensureBackupTable();
  let safetyBackupId = "";
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Restore é uma operação excepcional e precisa ser exclusiva:
    // enquanto o snapshot é reaplicado, nenhuma outra gravação
    // em dmp_data deve concorrer com a restauração.
    await client.query(
      "LOCK TABLE dmp_data IN EXCLUSIVE MODE"
    );
    // Capture the exact state under the lock, and commit safety copy + restore together.
    const safety = await storeEnvelope("PRE_RESTORE",client);
    safetyBackupId = safety.id;
    const verified = await client.query("SELECT payload, checksum FROM dmp_backups WHERE id = $1",[safety.id]);
    const saved = verified.rows[0];
    if (!saved || saved.checksum !== safety.envelope.checksum ||
        !saved.payload || checksum((({checksum:_,...base})=>base)(saved.payload)) !== safety.envelope.checksum) {
      throw new Error("Backup de segurança não confirmado. Restauração cancelada.");
    }
    for (const row of envelope.rows) {
      await client.query(
        `INSERT INTO dmp_data (id, payload, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (id)
         DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [row.id, JSON.stringify(row.payload)]
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  return {
    restoredRows: envelope.rows.length,
    restoredFrom: envelope.createdAt,
    safetyBackupId,
  };
}
