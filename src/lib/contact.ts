import { dbClient, DB_ACTIVE } from "@/db/client";

export type ContactStatus = "open" | "replied" | "archived";

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: ContactStatus;
  internalNotes: string | null;
  repliedAt: number | null;
  createdAt: number;
}

let schemaEnsured = false;

export async function ensureContactSchema(): Promise<void> {
  if (schemaEnsured || !DB_ACTIVE) return;
  await dbClient.execute(`
    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      topic TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      internal_notes TEXT,
      replied_at INTEGER,
      created_at INTEGER NOT NULL
    )
  `);

  const info = await dbClient.execute("PRAGMA table_info(contact_messages)");
  const cols = new Set(
    info.rows.map((r) => String((r as Record<string, unknown>).name ?? "")),
  );
  if (!cols.has("status")) {
    await dbClient.execute(
      "ALTER TABLE contact_messages ADD COLUMN status TEXT NOT NULL DEFAULT 'open'",
    );
  }
  if (!cols.has("internal_notes")) {
    await dbClient.execute(
      "ALTER TABLE contact_messages ADD COLUMN internal_notes TEXT",
    );
  }
  if (!cols.has("replied_at")) {
    await dbClient.execute(
      "ALTER TABLE contact_messages ADD COLUMN replied_at INTEGER",
    );
  }
  schemaEnsured = true;
}

export async function insertContactMessage(input: {
  name: string;
  email: string;
  topic: string;
  message: string;
}): Promise<void> {
  await ensureContactSchema();
  await dbClient.execute({
    sql: "INSERT INTO contact_messages (name, email, topic, message, status, created_at) VALUES (?, ?, ?, ?, 'open', ?)",
    args: [input.name, input.email, input.topic, input.message, Date.now()],
  });
}

function mapRow(row: Record<string, unknown>): ContactMessage {
  const rawStatus = String(row.status ?? "open");
  const status: ContactStatus =
    rawStatus === "replied" || rawStatus === "archived" ? rawStatus : "open";
  return {
    id: Number(row.id),
    name: String(row.name ?? ""),
    email: String(row.email ?? ""),
    topic: String(row.topic ?? "general"),
    message: String(row.message ?? ""),
    status,
    internalNotes: row.internal_notes != null ? String(row.internal_notes) : null,
    repliedAt: row.replied_at != null ? Number(row.replied_at) : null,
    createdAt: Number(row.created_at ?? 0),
  };
}

export async function listContactMessages(
  statusFilter: string = "open",
  limit = 150,
): Promise<{
  rows: ContactMessage[];
  counts: { open: number; replied: number; archived: number; total: number };
}> {
  if (!DB_ACTIVE) {
    return { rows: [], counts: { open: 0, replied: 0, archived: 0, total: 0 } };
  }
  await ensureContactSchema();

  const where =
    statusFilter === "open" || statusFilter === "replied" || statusFilter === "archived"
      ? "WHERE status = ?"
      : "";
  const args = where ? [statusFilter, limit] : [limit];

  const [listRes, countRes] = await Promise.all([
    dbClient.execute({
      sql: `SELECT id, name, email, topic, message, status, internal_notes, replied_at, created_at FROM contact_messages ${where} ORDER BY created_at DESC LIMIT ?`,
      args,
    }),
    dbClient.execute(
      "SELECT status, COUNT(*) as n FROM contact_messages GROUP BY status",
    ),
  ]);

  const counts = { open: 0, replied: 0, archived: 0, total: 0 };
  for (const r of countRes.rows) {
    const rec = r as Record<string, unknown>;
    const st = String(rec.status ?? "open");
    const n = Number(rec.n ?? 0);
    if (st === "open") counts.open = n;
    else if (st === "replied") counts.replied = n;
    else if (st === "archived") counts.archived = n;
    counts.total += n;
  }

  return {
    rows: listRes.rows.map((r) => mapRow(r as Record<string, unknown>)),
    counts,
  };
}

export async function countOpenContactMessages(): Promise<number> {
  if (!DB_ACTIVE) return 0;
  try {
    await ensureContactSchema();
    const res = await dbClient.execute(
      "SELECT COUNT(*) as n FROM contact_messages WHERE status = 'open'",
    );
    return Number((res.rows[0] as Record<string, unknown> | undefined)?.n ?? 0);
  } catch {
    return 0;
  }
}

export async function updateContactMessageStatus(
  id: number,
  status: ContactStatus,
): Promise<void> {
  if (!DB_ACTIVE) return;
  await ensureContactSchema();
  const repliedAt = status === "replied" ? Date.now() : null;
  await dbClient.execute({
    sql: "UPDATE contact_messages SET status = ?, replied_at = COALESCE(?, replied_at) WHERE id = ?",
    args: [status, repliedAt, id],
  });
}

export async function updateContactMessageNotes(
  id: number,
  internalNotes: string,
): Promise<void> {
  if (!DB_ACTIVE) return;
  await ensureContactSchema();
  await dbClient.execute({
    sql: "UPDATE contact_messages SET internal_notes = ? WHERE id = ?",
    args: [internalNotes.trim().slice(0, 1000) || null, id],
  });
}
