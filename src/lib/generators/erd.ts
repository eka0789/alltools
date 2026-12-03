export type ErdColumnType = "int" | "text" | "boolean" | "timestamp" | "json";
export type ErdExportTarget = "postgres" | "sqlite" | "drizzle-pg" | "prisma";

export interface ErdColumn {
  id: string;
  name: string;
  type: ErdColumnType;
  primaryKey?: boolean;
  nullable?: boolean;
  unique?: boolean;
  references?: { table: string; column: string };
}

export interface ErdTable {
  id: string;
  name: string;
  columns: ErdColumn[];
}

export const ERD_PRESETS: { label: string; tables: ErdTable[] }[] = [
  {
    label: "SaaS Starter (Users + Projects + Invoices)",
    tables: [
      {
        id: "t1",
        name: "users",
        columns: [
          { id: "c1", name: "id", type: "int", primaryKey: true },
          { id: "c2", name: "email", type: "text", unique: true },
          { id: "c3", name: "name", type: "text" },
          { id: "c4", name: "created_at", type: "timestamp" },
        ],
      },
      {
        id: "t2",
        name: "projects",
        columns: [
          { id: "c5", name: "id", type: "int", primaryKey: true },
          {
            id: "c6",
            name: "user_id",
            type: "int",
            references: { table: "users", column: "id" },
          },
          { id: "c7", name: "title", type: "text" },
          { id: "c8", name: "is_active", type: "boolean" },
        ],
      },
      {
        id: "t3",
        name: "invoices",
        columns: [
          { id: "c9", name: "id", type: "int", primaryKey: true },
          {
            id: "c10",
            name: "project_id",
            type: "int",
            references: { table: "projects", column: "id" },
          },
          { id: "c11", name: "amount_idr", type: "int" },
          { id: "c12", name: "paid_at", type: "timestamp", nullable: true },
        ],
      },
    ],
  },
  {
    label: "E-Commerce (Products + Orders + Items)",
    tables: [
      {
        id: "e1",
        name: "products",
        columns: [
          { id: "ec1", name: "id", type: "int", primaryKey: true },
          { id: "ec2", name: "slug", type: "text", unique: true },
          { id: "ec3", name: "price_idr", type: "int" },
          { id: "ec4", name: "stock", type: "int" },
        ],
      },
      {
        id: "e2",
        name: "orders",
        columns: [
          { id: "ec5", name: "id", type: "int", primaryKey: true },
          { id: "ec6", name: "invoice_no", type: "text", unique: true },
          { id: "ec7", name: "total_idr", type: "int" },
          { id: "ec8", name: "created_at", type: "timestamp" },
        ],
      },
      {
        id: "e3",
        name: "order_items",
        columns: [
          { id: "ec9", name: "id", type: "int", primaryKey: true },
          {
            id: "ec10",
            name: "order_id",
            type: "int",
            references: { table: "orders", column: "id" },
          },
          {
            id: "ec11",
            name: "product_id",
            type: "int",
            references: { table: "products", column: "id" },
          },
          { id: "ec12", name: "qty", type: "int" },
        ],
      },
    ],
  },
];

function safeIdent(raw: string, fallback = "col"): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_]/g, "_").replace(/^_+|_+$/g, "");
  return cleaned || fallback;
}

function toCamel(snake: string): string {
  return snake.replace(/_([a-z])/g, (_, ch: string) => ch.toUpperCase());
}

function toPascal(snake: string): string {
  const c = toCamel(snake);
  return c.charAt(0).toUpperCase() + c.slice(1);
}

export function exportErd(tables: ErdTable[], target: ErdExportTarget): string {
  if (target === "postgres") {
    return tables
      .map((t) => {
        const tName = safeIdent(t.name, "table_name");
        const defs = t.columns.map((c) => {
          const cName = safeIdent(c.name);
          const sqlType = c.primaryKey && c.type === "int"
            ? "SERIAL PRIMARY KEY"
            : c.type === "int"
              ? "INTEGER"
              : c.type === "boolean"
                ? "BOOLEAN"
                : c.type === "timestamp"
                  ? "TIMESTAMPTZ"
                  : c.type === "json"
                    ? "JSONB"
                    : "TEXT";
          const parts = [`  ${cName} ${sqlType}`];
          if (c.primaryKey && c.type !== "int") parts.push("PRIMARY KEY");
          if (!c.primaryKey && !c.nullable) parts.push("NOT NULL");
          if (c.unique) parts.push("UNIQUE");
          if (c.references?.table) {
            parts.push(
              `REFERENCES ${safeIdent(c.references.table)}(${safeIdent(c.references.column || "id")}) ON DELETE CASCADE`,
            );
          }
          return parts.join(" ");
        });
        return `CREATE TABLE ${tName} (\n${defs.join(",\n")}\n);`;
      })
      .join("\n\n");
  }

  if (target === "sqlite") {
    return tables
      .map((t) => {
        const tName = safeIdent(t.name, "table_name");
        const defs = t.columns.map((c) => {
          const cName = safeIdent(c.name);
          const sqlType =
            c.type === "int" || c.type === "boolean" || c.type === "timestamp"
              ? "INTEGER"
              : "TEXT";
          const parts = [`  ${cName} ${sqlType}`];
          if (c.primaryKey && c.type === "int") parts.push("PRIMARY KEY AUTOINCREMENT");
          else if (c.primaryKey) parts.push("PRIMARY KEY");
          if (!c.primaryKey && !c.nullable) parts.push("NOT NULL");
          if (c.unique) parts.push("UNIQUE");
          if (c.references?.table) {
            parts.push(
              `REFERENCES ${safeIdent(c.references.table)}(${safeIdent(c.references.column || "id")}) ON DELETE CASCADE`,
            );
          }
          return parts.join(" ");
        });
        return `CREATE TABLE ${tName} (\n${defs.join(",\n")}\n);`;
      })
      .join("\n\n");
  }

  if (target === "drizzle-pg") {
    const header = `import { pgTable, serial, integer, text, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";\n`;
    const body = tables
      .map((t) => {
        const tName = safeIdent(t.name, "table_name");
        const varName = toCamel(tName);
        const cols = t.columns.map((c) => {
          const cName = safeIdent(c.name);
          const prop = toCamel(cName);
          let expr = `text("${cName}")`;
          if (c.primaryKey && c.type === "int") expr = `serial("${cName}").primaryKey()`;
          else if (c.type === "int") expr = `integer("${cName}")`;
          else if (c.type === "boolean") expr = `boolean("${cName}")`;
          else if (c.type === "timestamp") expr = `timestamp("${cName}")`;
          else if (c.type === "json") expr = `jsonb("${cName}")`;

          if (!c.primaryKey && !c.nullable) expr += `.notNull()`;
          if (c.unique) expr += `.unique()`;
          if (c.references?.table) {
            const refVar = toCamel(safeIdent(c.references.table));
            const refCol = toCamel(safeIdent(c.references.column || "id"));
            expr += `.references(() => ${refVar}.${refCol}, { onDelete: "cascade" })`;
          }
          return `  ${prop}: ${expr},`;
        });
        return `export const ${varName} = pgTable("${tName}", {\n${cols.join("\n")}\n});`;
      })
      .join("\n\n");
    return `${header}\n${body}`;
  }

  // Prisma
  return tables
    .map((t) => {
      const tName = safeIdent(t.name, "Model");
      const model = toPascal(tName);
      const lines = t.columns.map((c) => {
        const cName = safeIdent(c.name);
        const prop = toCamel(cName);
        const pType =
          c.type === "int"
            ? "Int"
            : c.type === "boolean"
              ? "Boolean"
              : c.type === "timestamp"
                ? "DateTime"
                : c.type === "json"
                  ? "Json"
                  : "String";
        const opt = c.nullable && !c.primaryKey ? "?" : "";
        const attrs: string[] = [];
        if (c.primaryKey) {
          attrs.push("@id");
          if (c.type === "int") attrs.push("@default(autoincrement())");
        }
        if (c.unique) attrs.push("@unique");
        if (prop !== cName) attrs.push(`@map("${cName}")`);
        return `  ${prop} ${pType}${opt} ${attrs.join(" ")}`.trimEnd();
      });
      lines.push(`  @@map("${tName}")`);
      return `model ${model} {\n${lines.join("\n")}\n}`;
    })
    .join("\n\n");
}
