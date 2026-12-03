export interface RegexMatch {
  match: string;
  index: number;
  groups: string[];
}

export interface RegexTokenExplanation {
  token: string;
  meaning: string;
}

export const REGEX_PRESETS = [
  {
    label: "Nomor HP Indonesia",
    pattern: "^(?:\\+62|62|0)8[1-9][0-9]{7,10}$",
    flags: "gm",
    sample: "081234567890\n+6281398765432\n0215551234",
  },
  {
    label: "Email Valid",
    pattern: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
    flags: "gm",
    sample: "dev@aktifkoding.biz.id\ninvalid-email@\nuser+tag@gmail.com",
  },
  {
    label: "URL Slug",
    pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$",
    flags: "gm",
    sample: "next-saas-starter\nInvalid Slug!\napi-v2",
  },
  {
    label: "SemVer (v1.2.3)",
    pattern: "\\bv?(\\d+)\\.(\\d+)\\.(\\d+)(?:-([0-9A-Za-z-]+))?\\b",
    flags: "g",
    sample: "Rilis v1.4.0 dan 2.0.1-beta siap dipakai.",
  },
];

export function explainRegex(pattern: string): RegexTokenExplanation[] {
  const explanations: RegexTokenExplanation[] = [];
  const tokens: [RegExp, string][] = [
    [/^\^/, "Awal baris / awal string"],
    [/^\$/, "Akhir baris / akhir string"],
    [/^\\d/, "Digit angka (0–9)"],
    [/^\\D/, "Karakter selain angka"],
    [/^\\w/, "Huruf, angka, atau underscore (a-zA-Z0-9_)"],
    [/^\\s/, "Spasi, tab, atau baris baru"],
    [/^\\b/, "Batas kata (word boundary)"],
    [/^\(\?:/, "Non-capturing group (dikelompokkan tanpa ditangkap)"],
    [/^\(/, "Awal capture group"],
    [/^\)/, "Akhir group"],
    [/^\[[^\]]+\]/, "Kelas karakter: cocok dengan salah satu karakter di dalam kurung"],
    [/^\{\d+,\d*\}/, "Kuantifier jumlah pengulangan spesifik"],
    [/^\+/, "Cocok 1 kali atau lebih"],
    [/^\*/, "Cocok 0 kali atau lebih"],
    [/^\?/, "Opsional (0 atau 1 kali) / lazy modifier"],
    [/^\|/, "Operator ATAU (alternatif)"],
    [/^\./, "Karakter apa saja (kecuali newline)"],
  ];

  let rest = pattern;
  while (rest.length > 0 && explanations.length < 30) {
    let matched = false;
    for (const [re, meaning] of tokens) {
      const m = rest.match(re);
      if (m) {
        explanations.push({ token: m[0], meaning });
        rest = rest.slice(m[0].length);
        matched = true;
        break;
      }
    }
    if (!matched) {
      if (rest.startsWith("\\") && rest.length >= 2) {
        explanations.push({
          token: rest.slice(0, 2),
          meaning: `Karakter literal "${rest[1]}" (escaped)`,
        });
        rest = rest.slice(2);
      } else {
        explanations.push({ token: rest[0], meaning: `Karakter literal "${rest[0]}"` });
        rest = rest.slice(1);
      }
    }
  }
  return explanations;
}

export function evaluateRegex(
  pattern: string,
  flags: string,
  text: string,
): { ok: true; matches: RegexMatch[]; explanations: RegexTokenExplanation[] } | { ok: false; error: string } {
  if (!pattern) return { ok: true, matches: [], explanations: [] };
  const cleanFlags = Array.from(new Set(flags.replace(/[^gimsuy]/g, "").split(""))).join("");
  let re: RegExp;
  try {
    re = new RegExp(pattern, cleanFlags);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Pola regex tidak valid",
    };
  }

  const matches: RegexMatch[] = [];
  if (cleanFlags.includes("g")) {
    let m: RegExpExecArray | null;
    let guard = 0;
    while ((m = re.exec(text)) !== null && guard < 200) {
      guard += 1;
      matches.push({ match: m[0], index: m.index, groups: m.slice(1) });
      if (m[0].length === 0) re.lastIndex += 1;
    }
  } else {
    const m = re.exec(text);
    if (m) matches.push({ match: m[0], index: m.index, groups: m.slice(1) });
  }

  return { ok: true, matches, explanations: explainRegex(pattern) };
}
