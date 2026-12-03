#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

const BASE_URL = (process.env.AKTIFKODING_URL || "https://aktifkoding.biz.id").replace(/\/+$/, "");
const API_KEY = process.env.AKTIFKODING_API_KEY || "";

function printHelp() {
  console.log(`AktifKoding CLI

Penggunaan:
  aktifkoding search <query>          Cari developer tools di katalog AktifKoding
  aktifkoding info <slug>             Lihat detail & install command tool
  aktifkoding review <file>           Review file kode memakai AI Code Review
  aktifkoding review --diff           Review git diff lokal yang sedang aktif
  aktifkoding help                    Tampilkan panduan ini

Env opsional:
  AKTIFKODING_URL       Base URL instance (default: https://aktifkoding.biz.id)
  AKTIFKODING_API_KEY   API Key akun (ak_live_...) untuk kuota Pro & riwayat cloud
`);
}

async function cmdSearch(query) {
  if (!query) {
    console.error("Masukkan kata kunci: aktifkoding search <query>");
    process.exit(1);
  }
  const res = await fetch(`${BASE_URL}/api/v1/search?q=${encodeURIComponent(query)}&limit=10`);
  if (!res.ok) {
    console.error(`Gagal menghubungi API (${res.status})`);
    process.exit(1);
  }
  const data = await res.json();
  const items = data.tools || data.results || [];
  if (items.length === 0) {
    console.log("Tidak ada tool yang cocok.");
    return;
  }
  for (const t of items) {
    console.log(`- ${t.name} (${t.slug}) [${t.pricing}] — ${t.url}`);
    if (t.description) console.log(`  ${t.description}`);
  }
}

async function cmdInfo(slug) {
  if (!slug) {
    console.error("Masukkan slug tool: aktifkoding info <slug>");
    process.exit(1);
  }
  const res = await fetch(`${BASE_URL}/api/v1/tools/${encodeURIComponent(slug)}`);
  if (!res.ok) {
    console.error(`Tool "${slug}" tidak ditemukan (${res.status})`);
    process.exit(1);
  }
  const data = await res.json();
  const t = data.tool || data;
  console.log(`${t.name} (${t.slug})`);
  console.log(`URL: ${t.url}`);
  if (t.installCommand) console.log(`Install: $ ${t.installCommand}`);
  if (t.description) console.log(`\n${t.description}`);
}

async function cmdReview(args) {
  const isDiff = args.includes("--diff");
  let code = "";
  let mode = "code";
  let language = "typescript";

  if (isDiff) {
    mode = "diff";
    code = execSync("git diff", { encoding: "utf8" });
    if (!code.trim()) {
      code = execSync("git diff --staged", { encoding: "utf8" });
    }
    if (!code.trim()) {
      console.log("Tidak ada perubahan git diff untuk direview.");
      return;
    }
  } else {
    const file = args[0];
    if (!file) {
      console.error("Sertakan nama file atau --diff: aktifkoding review <file|--diff>");
      process.exit(1);
    }
    code = readFileSync(file, "utf8");
    const ext = file.split(".").pop()?.toLowerCase() || "";
    const map = { ts: "typescript", tsx: "typescript", js: "javascript", py: "python", go: "go", php: "php" };
    language = map[ext] || "other";
  }

  const headers = { "Content-Type": "application/json" };
  if (API_KEY) headers.Authorization = `Bearer ${API_KEY}`;

  const res = await fetch(`${BASE_URL}/api/review`, {
    method: "POST",
    headers,
    body: JSON.stringify({ code: code.slice(0, 20000), mode, language }),
  });

  const data = await res.json();
  if (!res.ok) {
    console.error(`Review gagal (${res.status}): ${data.error || "unknown"}`);
    process.exit(1);
  }

  console.log(`\n[AktifKoding AI Review] Skor: ${data.score}/100 (${data.engine})`);
  console.log(data.summary);
  if (Array.isArray(data.findings) && data.findings.length > 0) {
    console.log("\nTemuan:");
    for (const f of data.findings) {
      console.log(`- [${String(f.severity).toUpperCase()}] ${f.title}${f.line ? ` (Line ${f.line})` : ""}`);
      console.log(`  ${f.detail}`);
    }
  } else {
    console.log("\nBersih — tidak ada temuan.");
  }
}

async function main() {
  const [, , cmd, ...rest] = process.argv;
  if (!cmd || cmd === "help" || cmd === "--help" || cmd === "-h") {
    printHelp();
    return;
  }
  if (cmd === "search") return cmdSearch(rest.join(" "));
  if (cmd === "info") return cmdInfo(rest[0]);
  if (cmd === "review") return cmdReview(rest);
  printHelp();
  process.exit(1);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
