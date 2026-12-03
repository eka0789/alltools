"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Check, Copy, RefreshCw } from "lucide-react";
import { decodeJwt, formatSqlBasic, validateEnvText } from "@/lib/generators/quick-utils";

type Tab = "jwt" | "env" | "sql" | "encode";

const SAMPLE_JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfMTIzIiwiZW1haWwiOiJkZXZAYWt0aWZrb2RpbmcuYml6LmlkIiwicm9sZSI6InBybyIsImlhdCI6MTczNTY4OTYwMCwiZXhwIjoxODkzNDU2MDAwfQ.signature_demo";

const SAMPLE_ENV = `DATABASE_URL=libsql://alltools.turso.io
ADMIN_TOKEN=your-secret-here
DOKU_ENV=sandbox
DOKU_ENV=production
EMPTY_KEY=`;

const SAMPLE_SQL =
  "select u.id, u.email, count(o.id) as total_orders from users u left join orders o on o.user_id = u.id where u.created_at > 1700000000 group by u.id order by total_orders desc limit 20";

export function DevtoolsClient() {
  const [tab, setTab] = useState<Tab>("jwt");
  const [jwtInput, setJwtInput] = useState(SAMPLE_JWT);
  const [envInput, setEnvInput] = useState(SAMPLE_ENV);
  const [sqlInput, setSqlInput] = useState(SAMPLE_SQL);
  const [encodeInput, setEncodeInput] = useState("AktifKoding Pro 2026");
  const [uuids, setUuids] = useState<string[]>(() => [
    "550e8400-e29b-41d4-a716-446655440000",
  ]);
  const [copied, setCopied] = useState<string | null>(null);

  const jwtDecoded = useMemo(() => decodeJwt(jwtInput), [jwtInput]);
  const envReport = useMemo(() => validateEnvText(envInput), [envInput]);
  const formattedSql = useMemo(() => formatSqlBasic(sqlInput), [sqlInput]);

  const base64Val = useMemo(() => {
    try {
      const bytes = new TextEncoder().encode(encodeInput);
      let bin = "";
      bytes.forEach((b) => {
        bin += String.fromCharCode(b);
      });
      return btoa(bin);
    } catch {
      return "";
    }
  }, [encodeInput]);

  async function copyText(key: string, value: string) {
    await navigator.clipboard.writeText(value);
    setCopied(key);
    setTimeout(() => setCopied(null), 1400);
  }

  function generateUuids() {
    const list = Array.from({ length: 5 }, () => crypto.randomUUID());
    setUuids(list);
  }

  return (
    <div className="space-y-5">
      <div className="inline-flex flex-wrap rounded-lg border border-border bg-muted/40 p-1 text-xs">
        {[
          { id: "jwt", label: "JWT Decoder" },
          { id: "env", label: ".env Validator" },
          { id: "sql", label: "SQL Formatter" },
          { id: "encode", label: "Base64 / URL / UUID" },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as Tab)}
            className={`rounded-md px-3 py-1.5 font-medium ${
              tab === item.id
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "jwt" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card space-y-2 p-4">
            <p className="text-xs font-semibold text-muted-foreground">Token JWT</p>
            <textarea
              rows={8}
              value={jwtInput}
              onChange={(e) => setJwtInput(e.target.value)}
              className="input w-full font-mono text-xs"
            />
          </div>
          <div className="card space-y-3 p-4 text-xs">
            {jwtDecoded.ok ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Payload &amp; Header</span>
                  {jwtDecoded.data.expired !== null && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        jwtDecoded.data.expired
                          ? "bg-rose-500/15 text-rose-400"
                          : "bg-emerald-500/15 text-emerald-400"
                      }`}
                    >
                      {jwtDecoded.data.expired ? "Expired" : "Aktif"}
                    </span>
                  )}
                </div>
                <pre className="overflow-auto rounded-lg bg-muted/40 p-3 font-mono text-[11px]">
                  {JSON.stringify(
                    { header: jwtDecoded.data.header, payload: jwtDecoded.data.payload },
                    null,
                    2,
                  )}
                </pre>
              </>
            ) : (
              <p className="text-rose-400">{jwtDecoded.error}</p>
            )}
          </div>
        </div>
      )}

      {tab === "env" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card space-y-2 p-4">
            <p className="text-xs font-semibold text-muted-foreground">Isi file .env</p>
            <textarea
              rows={10}
              value={envInput}
              onChange={(e) => setEnvInput(e.target.value)}
              className="input w-full font-mono text-xs"
            />
          </div>
          <div className="card space-y-3 p-4 text-xs">
            <p className="font-semibold">
              Hasil Audit ({envReport.entries.length} variabel, {envReport.warnings.length} catatan)
            </p>
            {envReport.warnings.length === 0 ? (
              <p className="text-emerald-400">Bersih — tidak ada duplikat, key kosong, atau placeholder.</p>
            ) : (
              <ul className="space-y-2">
                {envReport.warnings.map((w, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-amber-300"
                  >
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {tab === "sql" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card space-y-2 p-4">
            <p className="text-xs font-semibold text-muted-foreground">SQL Mentah</p>
            <textarea
              rows={9}
              value={sqlInput}
              onChange={(e) => setSqlInput(e.target.value)}
              className="input w-full font-mono text-xs"
            />
          </div>
          <div className="card space-y-2 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-muted-foreground">SQL Terformat</span>
              <button
                type="button"
                onClick={() => void copyText("sql", formattedSql)}
                className="btn-secondary !px-2.5 !py-1 text-xs"
              >
                {copied === "sql" ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copied === "sql" ? "Disalin!" : "Salin"}
              </button>
            </div>
            <pre className="overflow-auto rounded-lg bg-muted/40 p-3 font-mono text-xs leading-relaxed">
              <code>{formattedSql}</code>
            </pre>
          </div>
        </div>
      )}

      {tab === "encode" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card space-y-3 p-4 text-xs">
            <p className="font-semibold">Base64 &amp; URL Encoder</p>
            <textarea
              rows={4}
              value={encodeInput}
              onChange={(e) => setEncodeInput(e.target.value)}
              className="input w-full font-mono text-xs"
            />
            <div>
              <span className="text-muted-foreground">Base64:</span>
              <div className="mt-1 flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2 font-mono">
                <span className="truncate">{base64Val}</span>
                <button
                  type="button"
                  onClick={() => void copyText("b64", base64Val)}
                  className="text-accent hover:underline"
                >
                  {copied === "b64" ? "Disalin" : "Salin"}
                </button>
              </div>
            </div>
            <div>
              <span className="text-muted-foreground">URL Encoded:</span>
              <div className="mt-1 flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2 font-mono">
                <span className="truncate">{encodeURIComponent(encodeInput)}</span>
                <button
                  type="button"
                  onClick={() => void copyText("url", encodeURIComponent(encodeInput))}
                  className="text-accent hover:underline"
                >
                  {copied === "url" ? "Disalin" : "Salin"}
                </button>
              </div>
            </div>
          </div>

          <div className="card space-y-3 p-4 text-xs">
            <div className="flex items-center justify-between">
              <p className="font-semibold">Generator UUID v4</p>
              <button
                type="button"
                onClick={generateUuids}
                className="btn-secondary !px-2.5 !py-1 text-xs"
              >
                <RefreshCw className="h-3 w-3" />
                Generate 5 UUID
              </button>
            </div>
            <ul className="space-y-2">
              {uuids.map((id) => (
                <li
                  key={id}
                  className="flex items-center justify-between rounded-lg border border-border bg-background/60 px-3 py-2 font-mono"
                >
                  <span>{id}</span>
                  <button
                    type="button"
                    onClick={() => void copyText(id, id)}
                    className="text-accent hover:underline"
                  >
                    {copied === id ? "Disalin" : "Salin"}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
