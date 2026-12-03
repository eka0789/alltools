"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Database, Link2, Plus, Trash2 } from "lucide-react";
import {
  ERD_PRESETS,
  exportErd,
  type ErdColumnType,
  type ErdExportTarget,
  type ErdTable,
} from "@/lib/generators/erd";

const TARGETS: { id: ErdExportTarget; label: string }[] = [
  { id: "drizzle-pg", label: "Drizzle ORM (PG)" },
  { id: "postgres", label: "PostgreSQL SQL" },
  { id: "sqlite", label: "SQLite SQL" },
  { id: "prisma", label: "Prisma Schema" },
];

export function ErdClient() {
  const [tables, setTables] = useState<ErdTable[]>(() => ERD_PRESETS[0].tables);
  const [target, setTarget] = useState<ErdExportTarget>("drizzle-pg");
  const [copied, setCopied] = useState(false);

  const output = useMemo(() => exportErd(tables, target), [tables, target]);

  const relations = useMemo(() => {
    const list: { from: string; to: string }[] = [];
    for (const t of tables) {
      for (const c of t.columns) {
        if (c.references?.table) {
          list.push({
            from: `${t.name}.${c.name}`,
            to: `${c.references.table}.${c.references.column || "id"}`,
          });
        }
      }
    }
    return list;
  }, [tables]);

  function addTable() {
    const idx = tables.length + 1;
    setTables((prev) => [
      ...prev,
      {
        id: `tbl-${idx}-${prev.length}`,
        name: `table_${idx}`,
        columns: [
          { id: `col-${idx}-1`, name: "id", type: "int", primaryKey: true },
          { id: `col-${idx}-2`, name: "name", type: "text" },
        ],
      },
    ]);
  }

  function removeTable(tableId: string) {
    setTables((prev) => prev.filter((t) => t.id !== tableId));
  }

  function renameTable(tableId: string, name: string) {
    setTables((prev) => prev.map((t) => (t.id === tableId ? { ...t, name } : t)));
  }

  function addColumn(tableId: string) {
    setTables((prev) =>
      prev.map((t) =>
        t.id === tableId
          ? {
              ...t,
              columns: [
                ...t.columns,
                {
                  id: `col-${t.columns.length + 1}-${tableId}`,
                  name: `col_${t.columns.length + 1}`,
                  type: "text",
                },
              ],
            }
          : t,
      ),
    );
  }

  function updateColumn(
    tableId: string,
    colId: string,
    patch: Partial<ErdTable["columns"][number]>,
  ) {
    setTables((prev) =>
      prev.map((t) =>
        t.id === tableId
          ? {
              ...t,
              columns: t.columns.map((c) => (c.id === colId ? { ...c, ...patch } : c)),
            }
          : t,
      ),
    );
  }

  function removeColumn(tableId: string, colId: string) {
    setTables((prev) =>
      prev.map((t) =>
        t.id === tableId
          ? { ...t, columns: t.columns.filter((c) => c.id !== colId) }
          : t,
      ),
    );
  }

  async function copyOutput() {
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted-foreground">Preset:</span>
        {ERD_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => setTables(p.tables)}
            className="chip"
          >
            {p.label}
          </button>
        ))}
        <button type="button" onClick={addTable} className="btn-primary ml-auto !py-1.5 text-xs">
          <Plus className="h-3.5 w-3.5" />
          Tambah Tabel
        </button>
      </div>

      {/* Visual Canvas */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {tables.map((t) => (
          <div key={t.id} className="card space-y-3 p-4">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
              <div className="flex items-center gap-1.5">
                <Database className="h-4 w-4 text-accent" />
                <input
                  type="text"
                  value={t.name}
                  onChange={(e) => renameTable(t.id, e.target.value)}
                  className="w-36 rounded bg-transparent font-mono text-sm font-bold text-foreground outline-none focus:bg-muted/50 focus:px-1.5"
                />
              </div>
              {tables.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeTable(t.id)}
                  aria-label="Hapus tabel"
                  className="text-muted-foreground hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="space-y-2 text-xs">
              {t.columns.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-background/60 p-2"
                >
                  <input
                    type="text"
                    value={c.name}
                    onChange={(e) => updateColumn(t.id, c.id, { name: e.target.value })}
                    className="min-w-[85px] flex-1 bg-transparent font-mono text-xs outline-none"
                  />
                  <select
                    value={c.type}
                    onChange={(e) =>
                      updateColumn(t.id, c.id, { type: e.target.value as ErdColumnType })
                    }
                    className="rounded border border-border bg-card px-1.5 py-0.5 text-[11px]"
                  >
                    <option value="int">int</option>
                    <option value="text">text</option>
                    <option value="boolean">bool</option>
                    <option value="timestamp">time</option>
                    <option value="json">json</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => updateColumn(t.id, c.id, { primaryKey: !c.primaryKey })}
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                      c.primaryKey ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    PK
                  </button>
                  <button
                    type="button"
                    onClick={() => updateColumn(t.id, c.id, { nullable: !c.nullable })}
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                      c.nullable ? "bg-amber-500/20 text-amber-400" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    NULL
                  </button>
                  {!c.primaryKey && (
                    <button
                      type="button"
                      onClick={() => removeColumn(t.id, c.id)}
                      aria-label="Hapus kolom"
                      className="text-muted-foreground hover:text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => addColumn(t.id)}
              className="btn-secondary w-full !py-1 text-[11px]"
            >
              <Plus className="h-3 w-3" />
              Tambah Kolom
            </button>
          </div>
        ))}
      </div>

      {relations.length > 0 && (
        <div className="card flex flex-wrap items-center gap-2 p-3.5 text-xs">
          <span className="flex items-center gap-1 font-semibold text-muted-foreground">
            <Link2 className="h-3.5 w-3.5 text-accent" />
            Relasi Foreign Key:
          </span>
          {relations.map((r) => (
            <span key={`${r.from}->${r.to}`} className="tag-badge font-mono">
              {r.from} → {r.to}
            </span>
          ))}
        </div>
      )}

      {/* Export Output */}
      <div className="card space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex flex-wrap rounded-lg border border-border bg-muted/40 p-1 text-xs">
            {TARGETS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTarget(t.id)}
                className={`rounded-md px-3 py-1 font-medium ${
                  target === t.id
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void copyOutput()}
            className="btn-secondary !px-3 !py-1.5 text-xs"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Disalin!" : "Salin Schema"}
          </button>
        </div>
        <pre className="max-h-96 overflow-auto rounded-lg border border-border bg-muted/40 p-4 font-mono text-xs leading-relaxed">
          <code>{output}</code>
        </pre>
      </div>
    </div>
  );
}
