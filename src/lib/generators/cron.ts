export const CRON_PRESETS = [
  { label: "Setiap menit", expr: "* * * * *" },
  { label: "Setiap 5 menit", expr: "*/5 * * * *" },
  { label: "Setiap jam", expr: "0 * * * *" },
  { label: "Setiap hari pukul 02:00", expr: "0 2 * * *" },
  { label: "Setiap Senin pukul 08:00", expr: "0 8 * * 1" },
  { label: "Hari kerja (Sen–Jum) jam 09:00", expr: "0 9 * * 1-5" },
  { label: "Tanggal 1 setiap bulan jam 00:00", expr: "0 0 1 * *" },
];

const DAY_NAMES_ID = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

function expandField(raw: string, min: number, max: number): number[] | null {
  const result = new Set<number>();
  for (const part of raw.split(",")) {
    const stepParts = part.split("/");
    if (stepParts.length > 2) return null;
    const step = stepParts[1] !== undefined ? Number.parseInt(stepParts[1], 10) : 1;
    if (!Number.isFinite(step) || step <= 0) return null;

    const range = stepParts[0];
    let start = min;
    let end = max;
    if (range !== "*") {
      if (range.includes("-")) {
        const [a, b] = range.split("-").map((n) => Number.parseInt(n, 10));
        if (!Number.isFinite(a) || !Number.isFinite(b) || a < min || b > max || a > b) {
          return null;
        }
        start = a;
        end = b;
      } else {
        const single = Number.parseInt(range, 10);
        if (!Number.isFinite(single) || single < min || single > max) return null;
        start = single;
        end = stepParts[1] !== undefined ? max : single;
      }
    }
    for (let v = start; v <= end; v += step) {
      result.add(v);
    }
  }
  return Array.from(result).sort((a, b) => a - b);
}

export function describeCronId(expr: string): { ok: true; summary: string } | { ok: false; error: string } {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) {
    return { ok: false, error: "Ekspresi cron harus tepat 5 bagian: menit jam tanggal bulan hari." };
  }
  const [min, hour, dom, mon, dow] = parts;
  const mins = expandField(min, 0, 59);
  const hours = expandField(hour, 0, 23);
  const doms = expandField(dom, 1, 31);
  const mons = expandField(mon, 1, 12);
  const dows = expandField(dow, 0, 6);
  if (!mins || !hours || !doms || !mons || !dows) {
    return { ok: false, error: "Terdapat angka atau rentang field cron yang tidak valid." };
  }

  const timeDesc =
    min === "*" && hour === "*"
      ? "Setiap menit"
      : min.startsWith("*/") && hour === "*"
        ? `Setiap ${min.slice(2)} menit`
        : min !== "*" && hour === "*"
          ? `Setiap jam pada menit ke-${min}`
          : min !== "*" && hour !== "*"
            ? `Pukul ${hour.padStart(2, "0")}:${min.padStart(2, "0")}`
            : `Menit ${min}, jam ${hour}`;

  const dateParts: string[] = [];
  if (dom !== "*") dateParts.push(`tanggal ${dom}`);
  if (mon !== "*") dateParts.push(`bulan ${mon}`);
  if (dow !== "*") {
    const names = dows.map((d) => DAY_NAMES_ID[d] ?? String(d)).join(", ");
    dateParts.push(`setiap hari ${names}`);
  }

  return {
    ok: true,
    summary: dateParts.length > 0 ? `${timeDesc}, ${dateParts.join(", ")}` : `${timeDesc}, setiap hari`,
  };
}

export function getNextCronRuns(
  expr: string,
  count = 5,
  fromDate = new Date(),
): { ok: true; runs: Date[] } | { ok: false; error: string } {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) {
    return { ok: false, error: "Format cron harus 5 field." };
  }
  const mins = expandField(parts[0], 0, 59);
  const hours = expandField(parts[1], 0, 23);
  const doms = expandField(parts[2], 1, 31);
  const mons = expandField(parts[3], 1, 12);
  const dows = expandField(parts[4], 0, 6);
  if (!mins || !hours || !doms || !mons || !dows) {
    return { ok: false, error: "Field cron tidak valid." };
  }

  const minSet = new Set(mins);
  const hourSet = new Set(hours);
  const domSet = new Set(doms);
  const monSet = new Set(mons);
  const dowSet = new Set(dows);

  const runs: Date[] = [];
  const cursor = new Date(fromDate.getTime());
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);

  const maxSteps = 60 * 24 * 60; // up to 60 days ahead
  for (let i = 0; i < maxSteps && runs.length < count; i++) {
    if (
      monSet.has(cursor.getMonth() + 1) &&
      domSet.has(cursor.getDate()) &&
      dowSet.has(cursor.getDay()) &&
      hourSet.has(cursor.getHours()) &&
      minSet.has(cursor.getMinutes())
    ) {
      runs.push(new Date(cursor.getTime()));
    }
    cursor.setMinutes(cursor.getMinutes() + 1);
  }

  return { ok: true, runs };
}
