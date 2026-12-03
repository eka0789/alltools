import { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { revokeApiKey } from "@/lib/api-keys";

export const runtime = "nodejs";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "login-required" }, { status: 401 });
  const { id } = await params;
  const revoked = await revokeApiKey(user.id, id);
  if (!revoked) return Response.json({ error: "not-found" }, { status: 404 });
  return Response.json({ ok: true });
}
