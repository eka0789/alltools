"use client";

import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import {
  curlToAxios,
  curlToFetch,
  curlToHttpie,
  parseCurlCommand,
} from "@/lib/generators/curl-converter";

const SAMPLE_CURL = `curl -X POST "https://api.aktifkoding.biz.id/v1/review" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ak_live_example_token" \\
  -d '{"language":"typescript","code":"const x = 1;"}'`;

type Target = "fetch" | "axios" | "httpie";

export function CurlConverterClient() {
  const [rawCurl, setRawCurl] = useState(SAMPLE_CURL);
  const [target, setTarget] = useState<Target>("fetch");
  const [copied, setCopied] = useState(false);

  const parsed = useMemo(() => parseCurlCommand(rawCurl), [rawCurl]);
  const output = useMemo(() => {
    if (target === "axios") return curlToAxios(parsed);
    if (target === "httpie") return curlToHttpie(parsed);
    return curlToFetch(parsed);
  }, [parsed, target]);

  async function copyOut() {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="curl-input" className="text-sm font-semibold">
            Perintah cURL
          </label>
          <button
            type="button"
            onClick={() => setRawCurl(SAMPLE_CURL)}
            className="text-xs text-accent hover:underline"
          >
            Muat contoh
          </button>
        </div>
        <textarea
          id="curl-input"
          rows={11}
          value={rawCurl}
          onChange={(e) => setRawCurl(e.target.value)}
          placeholder='curl -X GET "https://api.example.com/users" -H "Authorization: Bearer ..."'
          className="input mt-3 font-mono text-xs leading-relaxed"
        />
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
          <span className="tag-badge">Method: {parsed.method}</span>
          <span className="tag-badge">
            Headers: {Object.keys(parsed.headers).length}
          </span>
          <span className="tag-badge">{parsed.body ? "With body" : "No body"}</span>
        </div>
      </div>

      <div className="card flex flex-col p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {(
              [
                { id: "fetch", label: "fetch()" },
                { id: "axios", label: "Axios" },
                { id: "httpie", label: "HTTPie" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTarget(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  target === tab.id
                    ? "bg-accent text-accent-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void copyOut()}
            className="btn-secondary !px-3 !py-1.5 text-xs"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Disalin" : "Salin kode"}
          </button>
        </div>

        <pre className="mt-3 flex-1 overflow-x-auto rounded-lg border border-border bg-muted/40 p-4 font-mono text-xs leading-relaxed">
          <code>{output}</code>
        </pre>
      </div>
    </div>
  );
}
