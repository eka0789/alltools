"use client";

import { useEffect, useState } from "react";
import { Check, CheckCircle2, Copy, ShieldAlert } from "lucide-react";
import {
  buildDokuStringToSign,
  hmacSha256,
  sha256Base64,
  type WebhookMode,
} from "@/lib/generators/webhook-hmac";

const SAMPLE_BODY = JSON.stringify(
  { order: { invoice_number: "AK-20261208-DEMO", amount: 199000 }, transaction: { status: "SUCCESS" } },
  null,
  2,
);

export function WebhookHmacClient() {
  const [mode, setMode] = useState<WebhookMode>("doku");
  const [secret, setSecret] = useState("SK-demo-secret-key-local-only");
  const [rawBody, setRawBody] = useState(SAMPLE_BODY);
  const [clientId, setClientId] = useState("BRN-0000-DEMO");
  const [requestId, setRequestId] = useState("req-123456");
  const [timestamp, setTimestamp] = useState("2026-12-08T01:00:00Z");
  const [target, setTarget] = useState("/api/payments/doku/notify");
  const [expectedSig, setExpectedSig] = useState("");

  const [digest, setDigest] = useState("");
  const [stringToSign, setStringToSign] = useState("");
  const [result, setResult] = useState<{ hex: string; base64: string }>({ hex: "", base64: "" });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const bodyDigest = await sha256Base64(rawBody);
        const msg =
          mode === "doku"
            ? buildDokuStringToSign({
                clientId,
                requestId,
                requestTimestamp: timestamp,
                requestTarget: target,
                digestBase64: bodyDigest,
              })
            : rawBody;
        const sig = await hmacSha256(secret || " ", msg);
        if (!active) return;
        setDigest(bodyDigest);
        setStringToSign(msg);
        setResult(sig);
      } catch {
        // ignore WebCrypto edge errors on empty input
      }
    })();
    return () => {
      active = false;
    };
  }, [mode, secret, rawBody, clientId, requestId, timestamp, target]);

  const cleanExpected = expectedSig.trim().replace(/^HMACSHA256=/i, "").replace(/^sha256=/i, "");
  const matches =
    cleanExpected.length > 0 &&
    (cleanExpected === result.base64 || cleanExpected.toLowerCase() === result.hex.toLowerCase());

  async function copyHeader() {
    const val = mode === "doku" ? `HMACSHA256=${result.base64}` : result.hex;
    try {
      await navigator.clipboard.writeText(val);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card space-y-4 p-5">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode("doku")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              mode === "doku"
                ? "bg-accent text-accent-foreground"
                : "bg-muted text-muted-foreground"
            }`}
          >
            DOKU Checkout v1
          </button>
          <button
            type="button"
            onClick={() => setMode("raw")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              mode === "raw"
                ? "bg-accent text-accent-foreground"
                : "bg-muted text-muted-foreground"
            }`}
          >
            Raw Body HMAC (GitHub / Umum)
          </button>
        </div>

        <div>
          <label htmlFor="hmac-secret" className="text-xs font-semibold">
            Webhook Secret Key (lokal di browser)
          </label>
          <input
            id="hmac-secret"
            type="text"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            className="input mt-1.5 font-mono text-xs"
          />
        </div>

        {mode === "doku" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="doku-cid" className="text-xs font-semibold">Client-Id</label>
              <input
                id="doku-cid"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="input mt-1 font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor="doku-rid" className="text-xs font-semibold">Request-Id</label>
              <input
                id="doku-rid"
                value={requestId}
                onChange={(e) => setRequestId(e.target.value)}
                className="input mt-1 font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor="doku-ts" className="text-xs font-semibold">Request-Timestamp</label>
              <input
                id="doku-ts"
                value={timestamp}
                onChange={(e) => setTimestamp(e.target.value)}
                className="input mt-1 font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor="doku-target" className="text-xs font-semibold">Request-Target</label>
              <input
                id="doku-target"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="input mt-1 font-mono text-xs"
              />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="hmac-body" className="text-xs font-semibold">Raw JSON Payload</label>
          <textarea
            id="hmac-body"
            rows={6}
            value={rawBody}
            onChange={(e) => setRawBody(e.target.value)}
            className="input mt-1.5 font-mono text-xs"
          />
        </div>

        <div>
          <label htmlFor="hmac-compare" className="text-xs font-semibold">
            Bandingkan dengan Signature Header Masuk (Opsional)
          </label>
          <input
            id="hmac-compare"
            value={expectedSig}
            onChange={(e) => setExpectedSig(e.target.value)}
            placeholder="Tempel HMACSHA256=... atau sha256=..."
            className="input mt-1.5 font-mono text-xs"
          />
          {cleanExpected && (
            <p className={`mt-2 flex items-center gap-1.5 text-xs ${matches ? "text-success" : "text-warning"}`}>
              {matches ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Signature cocok!
                </>
              ) : (
                <>
                  <ShieldAlert className="h-4 w-4" />
                  Signature belum cocok — periksa raw body whitespace atau Request-Target.
                </>
              )}
            </p>
          )}
        </div>
      </div>

      <div className="card space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Hasil Perhitungan Web Crypto</h2>
          <button
            type="button"
            onClick={() => void copyHeader()}
            className="btn-secondary !px-3 !py-1.5 text-xs"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Disalin" : "Salin Signature"}
          </button>
        </div>

        <div>
          <p className="text-xs font-medium text-muted-foreground">SHA-256 Digest (Base64)</p>
          <pre className="mt-1 overflow-x-auto rounded-lg border border-border bg-muted/40 p-2.5 font-mono text-xs">
            <code>{digest}</code>
          </pre>
        </div>

        <div>
          <p className="text-xs font-medium text-muted-foreground">String-to-Sign</p>
          <pre className="mt-1 overflow-x-auto rounded-lg border border-border bg-muted/40 p-2.5 font-mono text-xs">
            <code>{stringToSign}</code>
          </pre>
        </div>

        <div>
          <p className="text-xs font-medium text-muted-foreground">HMAC-SHA256 (Base64 / DOKU Header)</p>
          <pre className="mt-1 overflow-x-auto rounded-lg border border-border bg-muted/40 p-2.5 font-mono text-xs">
            <code>{mode === "doku" ? `HMACSHA256=${result.base64}` : result.base64}</code>
          </pre>
        </div>

        <div>
          <p className="text-xs font-medium text-muted-foreground">HMAC-SHA256 (Hex)</p>
          <pre className="mt-1 overflow-x-auto rounded-lg border border-border bg-muted/40 p-2.5 font-mono text-xs">
            <code>{result.hex}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
