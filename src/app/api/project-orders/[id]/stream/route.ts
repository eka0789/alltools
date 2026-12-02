import { NextRequest } from "next/server";
import { resolveOrderAccess } from "@/lib/project-orders/access";
import { listOrderMessages } from "@/lib/project-orders/service";
import {
  getTyping,
  subscribeOrderEvents,
  touchPresence,
} from "@/lib/project-orders/realtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const preferStaff = req.nextUrl.searchParams.get("view") === "staff";
  const access = await resolveOrderAccess(id, { preferStaff });
  if (!access) {
    return new Response("Forbidden", { status: 403 });
  }

  const afterRaw = req.nextUrl.searchParams.get("after");
  let lastCursor = afterRaw ? Number.parseInt(afterRaw, 10) || Date.now() : Date.now();

  const actorKey =
    access.viewer.role === "customer"
      ? `customer:${access.viewer.userId}`
      : `staff:${access.viewer.staffName}`;
  const actorName =
    access.viewer.role === "customer" ? access.viewer.name : access.viewer.staffName;

  const encoder = new TextEncoder();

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

      const online = touchPresence(id, actorKey, {
        name: actorName,
        role: access.viewer.role,
      });
      send("init", {
        online,
        typers: getTyping(id),
        serverTime: Date.now(),
      });

      const unsubscribe = subscribeOrderEvents(id, (ev) => {
        if (ev.type === "message") {
          if (ev.message.createdAt > lastCursor) {
            lastCursor = ev.message.createdAt;
          }
          send("message", ev.message);
        } else if (ev.type === "read") {
          send("read", ev);
        } else if (ev.type === "typing") {
          send("typing", ev);
        } else if (ev.type === "presence") {
          send("presence", ev);
        } else if (ev.type === "order_updated") {
          send("order_updated", ev);
        }
      });

      // Incremental DB cursor fallback (2.5s) ensures messages delivered across
      // serverless/multi-process instances arrive even without shared memory.
      const dbSyncTimer = setInterval(async () => {
        if (closed) return;
        try {
          const { messages } = await listOrderMessages(id, {
            after: lastCursor,
            limit: 30,
          });
          for (const msg of messages) {
            if (msg.createdAt > lastCursor) {
              lastCursor = msg.createdAt;
            }
            send("message", msg);
          }
        } catch {
          // ignore transient db read error
        }
      }, 2500);

      const keepAliveTimer = setInterval(() => {
        if (closed) return;
        touchPresence(id, actorKey, { name: actorName, role: access.viewer.role });
        send("ping", { t: Date.now() });
      }, 15_000);

      const cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(dbSyncTimer);
        clearInterval(keepAliveTimer);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // already closed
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
