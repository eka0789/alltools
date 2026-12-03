import { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  listUserPushSubscriptions,
  removePushSubscription,
  savePushSubscription,
  webPushVapidPublicKey,
} from "@/lib/web-push";

export const runtime = "nodejs";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "login-required" }, { status: 401 });
  const subs = await listUserPushSubscriptions(user.id);
  return Response.json({
    ok: true,
    vapidPublicKey: webPushVapidPublicKey(),
    subscriptionCount: subs.length,
  });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "login-required" }, { status: 401 });

  let body: { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ error: "bad-json" }, { status: 400 });
  }

  const endpoint = String(body.endpoint ?? "").trim();
  const p256dh = String(body.keys?.p256dh ?? "").trim();
  const auth = String(body.keys?.auth ?? "").trim();
  if (!endpoint.startsWith("https://") || !p256dh || !auth) {
    return Response.json({ error: "invalid-subscription" }, { status: 400 });
  }

  const sub = await savePushSubscription({
    userId: user.id,
    endpoint,
    p256dh,
    auth,
    userAgent: req.headers.get("user-agent") ?? "",
  });
  return Response.json({ ok: true, id: sub.id }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "login-required" }, { status: 401 });

  let endpoint = "";
  try {
    const body = (await req.json()) as { endpoint?: string };
    endpoint = String(body.endpoint ?? "").trim();
  } catch {
    endpoint = "";
  }
  if (!endpoint) return Response.json({ error: "missing-endpoint" }, { status: 400 });
  const removed = await removePushSubscription(user.id, endpoint);
  return Response.json({ ok: true, removed });
}
