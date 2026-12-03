export interface DecodedJwt {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
  expired: boolean | null;
  expiresAtIso: string | null;
}

function decodeBase64Url(segment: string): string {
  const padded = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  const base64 = padded + "=".repeat(padLen);
  if (typeof atob === "function") {
    const bin = atob(base64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(base64, "base64").toString("utf8");
}

export function decodeJwt(token: string, nowSec = Math.floor(Date.now() / 1000)): {
  ok: true;
  data: DecodedJwt;
} | { ok: false; error: string } {
  const parts = token.trim().split(".");
  if (parts.length !== 3) {
    return { ok: false, error: "Token JWT harus terdiri dari 3 bagian (header.payload.signature)." };
  }
  try {
    const header = JSON.parse(decodeBase64Url(parts[0])) as Record<string, unknown>;
    const payload = JSON.parse(decodeBase64Url(parts[1])) as Record<string, unknown>;
    const exp = typeof payload.exp === "number" ? payload.exp : null;
    return {
      ok: true,
      data: {
        header,
        payload,
        signature: parts[2],
        expired: exp !== null ? exp < nowSec : null,
        expiresAtIso: exp !== null ? new Date(exp * 1000).toISOString() : null,
      },
    };
  } catch {
    return { ok: false, error: "Gagal mendekode header atau payload JWT (base64url/JSON invalid)." };
  }
}

export interface EnvValidationResult {
  entries: { key: string; value: string; line: number }[];
  warnings: string[];
  duplicates: string[];
}

export function validateEnvText(raw: string): EnvValidationResult {
  const lines = raw.split(/\r?\n/);
  const entries: { key: string; value: string; line: number }[] = [];
  const warnings: string[] = [];
  const seen = new Map<string, number>();
  const duplicates: string[] = [];

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) {
      warnings.push(`Baris ${idx + 1}: Format tidak valid (tidak ada tanda '=').`);
      return;
    }
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!/^[A-Z_][A-Z0-9_]*$/i.test(key)) {
      warnings.push(`Baris ${idx + 1}: Nama variabel "${key}" sebaiknya huruf kapital + underscore.`);
    }
    if (seen.has(key)) {
      duplicates.push(key);
      warnings.push(`Baris ${idx + 1}: Duplikat key "${key}" (sebelumnya di baris ${seen.get(key)}).`);
    } else {
      seen.set(key, idx + 1);
    }
    if (!value) {
      warnings.push(`Baris ${idx + 1}: "${key}" bernilai kosong.`);
    } else if (/^(your[-_]|changeme|xxx|example|sk-test)/i.test(value)) {
      warnings.push(`Baris ${idx + 1}: "${key}" masih memakai nilai placeholder.`);
    }
    entries.push({ key, value, line: idx + 1 });
  });

  return { entries, warnings, duplicates: Array.from(new Set(duplicates)) };
}

export function formatSqlBasic(sqlText: string): string {
  const keywords = [
    "SELECT",
    "FROM",
    "WHERE",
    "INNER JOIN",
    "LEFT JOIN",
    "RIGHT JOIN",
    "GROUP BY",
    "ORDER BY",
    "HAVING",
    "LIMIT",
    "OFFSET",
    "INSERT INTO",
    "VALUES",
    "UPDATE",
    "SET",
    "DELETE FROM",
    "AND",
    "OR",
  ];
  let formatted = sqlText.replace(/\s+/g, " ").trim();
  for (const kw of keywords) {
    const re = new RegExp(`\\b${kw}\\b`, "gi");
    formatted = formatted.replace(re, kw === "AND" || kw === "OR" ? `\n  ${kw}` : `\n${kw}`);
  }
  return formatted.trim();
}
