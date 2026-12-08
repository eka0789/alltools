export interface ParsedCurl {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string | null;
  authBasic: string | null;
}

function tokenizeCommand(raw: string): string[] {
  const normalized = raw.replace(/\\\r?\n/g, " ").trim();
  const tokens: string[] = [];
  let current = "";
  let quote: "'" | '"' | null = null;

  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i];
    if (quote) {
      if (ch === "\\" && quote === '"' && i + 1 < normalized.length) {
        current += normalized[i + 1];
        i += 1;
      } else if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }

    if (ch === "'" || ch === '"') {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = "";
      }
    } else if (ch === "\\" && i + 1 < normalized.length) {
      current += normalized[i + 1];
      i += 1;
    } else {
      current += ch;
    }
  }
  if (current.length > 0) tokens.push(current);
  return tokens;
}

export function parseCurlCommand(raw: string): ParsedCurl {
  const tokens = tokenizeCommand(raw);
  let url = "";
  let method = "";
  const headers: Record<string, string> = {};
  const dataParts: string[] = [];
  let authBasic: string | null = null;

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (i === 0 && tok.toLowerCase() === "curl") continue;

    if ((tok === "-X" || tok === "--request") && i + 1 < tokens.length) {
      method = tokens[++i].toUpperCase();
    } else if ((tok === "-H" || tok === "--header") && i + 1 < tokens.length) {
      const h = tokens[++i];
      const colon = h.indexOf(":");
      if (colon > 0) {
        headers[h.slice(0, colon).trim()] = h.slice(colon + 1).trim();
      }
    } else if (
      (tok === "-d" ||
        tok === "--data" ||
        tok === "--data-raw" ||
        tok === "--data-binary" ||
        tok === "--data-urlencode") &&
      i + 1 < tokens.length
    ) {
      dataParts.push(tokens[++i]);
    } else if ((tok === "-u" || tok === "--user") && i + 1 < tokens.length) {
      authBasic = tokens[++i];
    } else if (tok === "-G" || tok === "--get") {
      method = "GET";
    } else if (tok.startsWith("http://") || tok.startsWith("https://")) {
      url = tok;
    } else if (!tok.startsWith("-") && !url && tok.includes(".")) {
      url = `https://${tok}`;
    }
  }

  const body = dataParts.length > 0 ? dataParts.join("&") : null;
  if (!method) {
    method = body ? "POST" : "GET";
  }
  return {
    url: url || "https://api.example.com/v1/resource",
    method,
    headers,
    body,
    authBasic,
  };
}

export function curlToFetch(parsed: ParsedCurl): string {
  const headers: Record<string, string> = { ...parsed.headers };
  if (parsed.authBasic && !headers.Authorization && !headers.authorization) {
    headers.Authorization = `Basic ${typeof btoa === "function" ? btoa(parsed.authBasic) : Buffer.from(parsed.authBasic).toString("base64")}`;
  }

  const opts: string[] = [];
  if (parsed.method !== "GET") {
    opts.push(`  method: ${JSON.stringify(parsed.method)},`);
  }
  if (Object.keys(headers).length > 0) {
    const headerLines = Object.entries(headers)
      .map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)},`)
      .join("\n");
    opts.push(`  headers: {\n${headerLines}\n  },`);
  }
  if (parsed.body && parsed.method !== "GET") {
    let isJson = false;
    try {
      JSON.parse(parsed.body);
      isJson = true;
    } catch {
      isJson = false;
    }
    opts.push(
      isJson
        ? `  body: JSON.stringify(${parsed.body}),`
        : `  body: ${JSON.stringify(parsed.body)},`,
    );
  }

  const init = opts.length > 0 ? `, {\n${opts.join("\n")}\n}` : "";
  return `const res = await fetch(${JSON.stringify(parsed.url)}${init});
if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
const data = await res.json();
console.log(data);`;
}

export function curlToAxios(parsed: ParsedCurl): string {
  const headers: Record<string, string> = { ...parsed.headers };
  const lines: string[] = [
    `import axios from "axios";`,
    ``,
    `const { data } = await axios.request({`,
    `  url: ${JSON.stringify(parsed.url)},`,
    `  method: ${JSON.stringify(parsed.method)},`,
  ];
  if (Object.keys(headers).length > 0) {
    lines.push(`  headers: ${JSON.stringify(headers, null, 4).replace(/\n/g, "\n  ")},`);
  }
  if (parsed.authBasic) {
    const [username, password = ""] = parsed.authBasic.split(":");
    lines.push(`  auth: { username: ${JSON.stringify(username)}, password: ${JSON.stringify(password)} },`);
  }
  if (parsed.body && parsed.method !== "GET") {
    try {
      const obj = JSON.parse(parsed.body);
      lines.push(`  data: ${JSON.stringify(obj, null, 4).replace(/\n/g, "\n  ")},`);
    } catch {
      lines.push(`  data: ${JSON.stringify(parsed.body)},`);
    }
  }
  lines.push(`});`, `console.log(data);`);
  return lines.join("\n");
}

export function curlToHttpie(parsed: ParsedCurl): string {
  const parts: string[] = ["http", parsed.method, JSON.stringify(parsed.url)];
  for (const [k, v] of Object.entries(parsed.headers)) {
    parts.push(JSON.stringify(`${k}:${v}`));
  }
  if (parsed.authBasic) {
    parts.push("-a", JSON.stringify(parsed.authBasic));
  }
  if (parsed.body && parsed.method !== "GET") {
    parts.push(`<<< ${JSON.stringify(parsed.body)}`);
  }
  return parts.join(" ");
}
