"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Sparkles } from "lucide-react";
import { generateFromJson, type SchemaFormat } from "@/lib/generators/json-schema";

const SAMPLE_JSON = `{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "email": "dev@aktifkoding.biz.id",
  "website": "https://aktifkoding.biz.id",
  "isPro": true,
  "credits": 200,
  "tags": ["nextjs", "typescript"],
  "profile": {
    "role": "Fullstack",
    "joinedAt": "2026-10-01T08:00:00Z"
  }
}`;

const FORMATS: { id: SchemaFormat; label: string }[] = [
  { id: "typescript", label: "TypeScript Interface" },
  { id: "zod", label: "Zod Schema" },
  { id: "drizzle-pg", label: "Drizzle PostgreSQL" },
  { id: "drizzle-sqlite", label: "Drizzle SQLite" },
];

export function JsonToSchemaClient() {
  const [rawJson, setRawJson] = useState(SAMPLE_JSON);
  const [rootName, setRootName] = useState("UserAccount");
  const [format, setFormat] = useState<SchemaFormat>("zod");
  const [copied, setCopied] = useState(false);

  const result = useMemo(
    () => generateFromJson(rawJson, rootName, format),
    [rawJson, rootName, format],
  );

  async function copyOutput() {
    if (!result.ok) return;
    await navigator.clipboard.writeText(result.output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex flex-wrap rounded-lg border border-border bg-muted/40 p-1 text-xs">
          {FORMATS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFormat(f.id)}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                format === f.id
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={rootName}
          onChange={(e) => setRootName(e.target.value)}
          placeholder="Nama Root (mis. User)"
          aria-label="Nama Root"
          className="input max-w-[200px] text-xs"
        />
        <button
          type="button"
          onClick={() => setRawJson(SAMPLE_JSON)}
          className="chip ml-auto gap-1 text-xs"
        >
          <Sparkles className="h-3 w-3 text-accent" />
          Reset Contoh
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card space-y-2 p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-muted-foreground">Input JSON</span>
            <button
              type="button"
              onClick={() => {
                try {
                  setRawJson(JSON.stringify(JSON.parse(rawJson), null, 2));
                } catch {
                  // ignore
                }
              }}
              className="text-accent hover:underline"
            >
              Prettify JSON
            </button>
          </div>
          <textarea
            rows={18}
            value={rawJson}
            onChange={(e) => setRawJson(e.target.value)}
            className="input w-full font-mono text-xs leading-relaxed"
            placeholder="Tempel JSON di sini..."
          />
        </div>

        <div className="card flex flex-col space-y-2 p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-muted-foreground">Output Kode</span>
            <button
              type="button"
              disabled={!result.ok}
              onClick={() => void copyOutput()}
              className="btn-secondary !px-2.5 !py-1 text-xs disabled:opacity-50"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Disalin!" : "Salin"}
            </button>
          </div>
          {result.ok ? (
            <pre className="flex-1 overflow-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-xs leading-relaxed text-foreground">
              <code>{result.output}</code>
            </pre>
          ) : (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-400">
              {result.error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
