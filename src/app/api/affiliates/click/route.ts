import { NextRequest } from "next/server";
import { recordAffiliateClick } from "@/lib/affiliates";
import { clientIp, rateLimitPersistent } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!(await rateLimitPersistent(`aff-click:${clientIp(req)}`, 30, 60_000)).ok) {
    return Response.json({ ok: false }, { status: 429 });
  }
  let code = "";
  try {
    const body = (await req.json()) as { code?: string };
    code = String(body.code ?? "");
  } catch {
    code = "";
  }
  const recorded = await recordAffiliateClick(code);
  return Response.json({ ok: true, recorded });
}
