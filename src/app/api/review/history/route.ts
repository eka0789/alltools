import { getSessionUser } from "@/lib/auth";
import { listAiReviewHistory } from "@/lib/ai-review-history";

export const runtime = "nodejs";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return Response.json({ ok: true, authenticated: false, items: [] });

  const items = await listAiReviewHistory(user.id, 30);
  return Response.json({ ok: true, authenticated: true, items });
}
