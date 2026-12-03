export type SchemaFormat = "typescript" | "zod" | "drizzle-pg" | "drizzle-sqlite";

function toPascal(name: string): string {
  const cleaned = name
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");
  return cleaned || "RootPayload";
}

function toCamel(name: string): string {
  const pascal = toPascal(name);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

function toSnake(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase() || "col";
}

function isIsoDate(val: string): boolean {
  return /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})?)?$/.test(val);
}

function isEmail(val: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val);
}

function isUrl(val: string): boolean {
  return /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(val);
}

function isUuid(val: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val);
}

export function generateFromJson(
  rawJson: string,
  rootName = "Root",
  format: SchemaFormat = "typescript",
): { ok: true; output: string } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? `JSON tidak valid: ${err.message}` : "JSON tidak valid",
    };
  }

  const rootPascal = toPascal(rootName);

  if (format === "typescript") {
    const blocks: string[] = [];
    const seen = new Set<string>();

    function inferTs(val: unknown, nameHint: string): string {
      if (val === null) return "null";
      if (Array.isArray(val)) {
        if (val.length === 0) return "unknown[]";
        const itemTypes = Array.from(new Set(val.map((item) => inferTs(item, `${nameHint}Item`))));
        const union = itemTypes.length > 1 ? `(${itemTypes.join(" | ")})` : itemTypes[0];
        return `${union}[]`;
      }
      if (typeof val === "object") {
        let ifaceName = toPascal(nameHint);
        if (seen.has(ifaceName)) {
          let i = 2;
          while (seen.has(`${ifaceName}${i}`)) i += 1;
          ifaceName = `${ifaceName}${i}`;
        }
        seen.add(ifaceName);
        const obj = val as Record<string, unknown>;
        const entries = Object.entries(obj);
        const lines = entries.map(([k, v]) => {
          const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
          const optional = v === undefined || v === null ? "?" : "";
          const tsType = v === null ? "unknown | null" : inferTs(v, `${ifaceName}${toPascal(k)}`);
          return `  ${safeKey}${optional}: ${tsType};`;
        });
        blocks.push(`export interface ${ifaceName} {\n${lines.join("\n")}\n}`);
        return ifaceName;
      }
      return typeof val;
    }

    const rootType = inferTs(parsed, rootPascal);
    if (!blocks.some((b) => b.includes(`interface ${rootPascal} `))) {
      blocks.push(`export type ${rootPascal} = ${rootType};`);
    }
    return { ok: true, output: blocks.join("\n\n") };
  }

  if (format === "zod") {
    const blocks: string[] = ['import { z } from "zod";'];
    function inferZod(val: unknown, nameHint: string): string {
      if (val === null) return "z.null()";
      if (Array.isArray(val)) {
        if (val.length === 0) return "z.array(z.unknown())";
        return `z.array(${inferZod(val[0], `${nameHint}Item`)})`;
      }
      if (typeof val === "object") {
        const obj = val as Record<string, unknown>;
        const fields = Object.entries(obj).map(([k, v]) => {
          const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
          const zExpr = v === null ? "z.unknown().nullable()" : inferZod(v, `${nameHint}${toPascal(k)}`);
          return `  ${safeKey}: ${zExpr},`;
        });
        return `z.object({\n${fields.join("\n")}\n})`;
      }
      if (typeof val === "string") {
        if (isUuid(val)) return "z.string().uuid()";
        if (isEmail(val)) return "z.string().email()";
        if (isUrl(val)) return "z.string().url()";
        if (isIsoDate(val)) return "z.string().datetime()";
        return "z.string()";
      }
      if (typeof val === "number") return Number.isInteger(val) ? "z.number().int()" : "z.number()";
      if (typeof val === "boolean") return "z.boolean()";
      return "z.unknown()";
    }

    const schemaVar = `${toCamel(rootPascal)}Schema`;
    const body = inferZod(parsed, rootPascal);
    blocks.push(`export const ${schemaVar} = ${body};`);
    blocks.push(`export type ${rootPascal} = z.infer<typeof ${schemaVar}>;`);
    return { ok: true, output: blocks.join("\n\n") };
  }

  // Drizzle PG / SQLite
  const sampleObj = Array.isArray(parsed)
    ? (parsed[0] && typeof parsed[0] === "object" && !Array.isArray(parsed[0])
        ? (parsed[0] as Record<string, unknown>)
        : null)
    : parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : null;

  if (!sampleObj) {
    return { ok: false, error: "Drizzle table membutuhkan objek JSON (atau array of objects)." };
  }

  const tableName = toSnake(rootPascal);
  const varName = toCamel(rootPascal);
  const isPg = format === "drizzle-pg";

  const cols = Object.entries(sampleObj).map(([k, v]) => {
    const colKey = toCamel(k);
    const colDb = toSnake(k);
    if (k === "id") {
      if (typeof v === "number") {
        return isPg
          ? `  id: serial("id").primaryKey(),`
          : `  id: integer("id").primaryKey({ autoIncrement: true }),`;
      }
      return `  id: text("id").primaryKey(),`;
    }
    if (typeof v === "number") {
      return isPg
        ? `  ${colKey}: integer("${colDb}").notNull(),`
        : `  ${colKey}: integer("${colDb}").notNull(),`;
    }
    if (typeof v === "boolean") {
      return isPg
        ? `  ${colKey}: boolean("${colDb}").notNull().default(false),`
        : `  ${colKey}: integer("${colDb}", { mode: "boolean" }).notNull().default(false),`;
    }
    if (v === null) {
      return `  ${colKey}: text("${colDb}"),`;
    }
    if (typeof v === "object") {
      return isPg
        ? `  ${colKey}: jsonb("${colDb}").notNull(),`
        : `  ${colKey}: text("${colDb}").notNull().default("${Array.isArray(v) ? "[]" : "{}"}"),`;
    }
    return `  ${colKey}: text("${colDb}").notNull(),`;
  });

  const imports = isPg
    ? `import { pgTable, serial, integer, text, boolean, jsonb } from "drizzle-orm/pg-core";`
    : `import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core";`;

  const fn = isPg ? "pgTable" : "sqliteTable";
  const output = `${imports}\n\nexport const ${varName} = ${fn}("${tableName}", {\n${cols.join("\n")}\n});`;
  return { ok: true, output };
}
