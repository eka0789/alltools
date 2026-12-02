import { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  getUnreadUserNotificationCount,
  listUserNotifications,
} from "@/lib/project-orders/notifications";
import { subscribeUserNotifications } from "@/lib/project-orders/realtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const encoder = new TextEncoder();
  let lastSeenAt = Date.now();

  const stream = new ReadableStream({
    start(controller) {
      let closed = false;

      const send = (eventName: string, payload: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`),
          );
        } catch {
          cleanup();
        }
      };

      void getUnreadUserNotificationCount(user.id).then((unreadCount) => {
        send("init", { unreadCount });
      });

      const unsubscribe = subscribeUserNotifications(user.id, (notif) => {
        if (notif.createdAt > lastSeenAt) lastSeenAt = notif.createdAt;
        send("notification", notif);
      });

      const dbPoll = setInterval(async () => {
        if (closed) return;
        try {
          const recent = await listUserNotifications(user.id, { limit: 5 });
          for (const n of recent.reverse()) {
            if (n.createdAt > lastSeenAt) {
              lastSeenAt = n.createdAt;
              send("notification", n);
            }
          }
        } catch {
          // ignore
        }
      }, 5000);

      const keepAlive = setInterval(() => {
        send("ping", { t: Date.now() });
      }, 20_000);

      const cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(dbPoll);
        clearInterval(keepAlive);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // ignore
        }
      };

      req.signal.addEventListener("abort", cleanup, { once: true });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
