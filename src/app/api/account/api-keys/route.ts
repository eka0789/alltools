import { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createApiKey, listApiKeys } from "@/lib/api-keys";

export const runtime = "nodejs";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "login-required" }, { status: 401 });
  const keys = await listApiKeys(user.id);
  return Response.json({
    ok: true,
    keys: keys.map((k) => ({
      id: k.id,
      name: k.name,
      keyPrefix: k.keyPrefix,
      lastUsedAt: k.lastUsedAt,
      createdAt: k.createdAt,
    })),
  });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "login-required" }, { status: 401 });

  let name = "CLI Key";
  try {
    const body = (await req.json()) as { name?: string };
    if (body.name) name = String(body.name);
  } catch {
    // default name
  }

  const { keyRow, rawKey } = await createApiKey(user.id, name);
  return Response.json(
    {
      ok: true,
      rawKey,
      key: {
        id: keyRow.id,
        name: keyRow.name,
        keyPrefix: keyRow.keyPrefix,
        lastUsedAt: keyRow.lastUsedAt,
        createdAt: keyRow.createdAt,
      },
    },
    { status: 201 },
  );
}
