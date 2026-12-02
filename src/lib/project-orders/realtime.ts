import { EventEmitter } from "node:events";

export type OrderRealtimeEvent =
  | {
      type: "message";
      orderId: string;
      message: {
        id: string;
        orderId: string;
        conversationId: string;
        senderRole: string;
        senderId: string;
        senderName: string;
        body: string;
        replyToMessageId: string | null;
        replyPreview?: { id: string; senderName: string; body: string } | null;
        readAt: number | null;
        createdAt: number;
        attachments: {
          id: string;
          originalName: string;
          mimeType: string;
          sizeBytes: number;
          downloadUrl: string;
        }[];
      };
    }
  | {
      type: "read";
      orderId: string;
      readerRole: "customer" | "staff";
      readAt: number;
    }
  | {
      type: "typing";
      orderId: string;
      typers: { name: string; role: string }[];
    }
  | {
      type: "presence";
      orderId: string;
      online: { name: string; role: string }[];
    }
  | {
      type: "order_updated";
      orderId: string;
      reason: string;
      at: number;
    };

export interface UserNotificationRealtimePayload {
  id: string;
  userId: number;
  orderId: string | null;
  type: string;
  title: string;
  body: string;
  link: string | null;
  readAt: number | null;
  createdAt: number;
}

interface TypingEntry {
  name: string;
  role: string;
  expiresAt: number;
}

interface PresenceEntry {
  name: string;
  role: string;
  lastSeenAt: number;
}

interface RealtimeBus {
  emitter: EventEmitter;
  typing: Map<string, Map<string, TypingEntry>>;
  presence: Map<string, Map<string, PresenceEntry>>;
}

const g = globalThis as unknown as { __aktifkodingRealtime?: RealtimeBus };

function getBus(): RealtimeBus {
  if (!g.__aktifkodingRealtime) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(200);
    g.__aktifkodingRealtime = {
      emitter,
      typing: new Map(),
      presence: new Map(),
    };
  }
  return g.__aktifkodingRealtime;
}

export function emitOrderEvent(orderId: string, event: OrderRealtimeEvent): void {
  getBus().emitter.emit(`order:${orderId}`, event);
}

export function subscribeOrderEvents(
  orderId: string,
  listener: (event: OrderRealtimeEvent) => void,
): () => void {
  const bus = getBus();
  const channel = `order:${orderId}`;
  bus.emitter.on(channel, listener);
  return () => {
    bus.emitter.off(channel, listener);
  };
}

export function emitUserNotification(
  userId: number,
  notification: UserNotificationRealtimePayload,
): void {
  getBus().emitter.emit(`user-notif:${userId}`, notification);
}

export function subscribeUserNotifications(
  userId: number,
  listener: (notification: UserNotificationRealtimePayload) => void,
): () => void {
  const bus = getBus();
  const channel = `user-notif:${userId}`;
  bus.emitter.on(channel, listener);
  return () => {
    bus.emitter.off(channel, listener);
  };
}

export function getTyping(orderId: string): { name: string; role: string }[] {
  const bus = getBus();
  const map = bus.typing.get(orderId);
  if (!map) return [];
  const now = Date.now();
  const active: { name: string; role: string }[] = [];
  for (const [k, v] of map) {
    if (v.expiresAt <= now) {
      map.delete(k);
    } else {
      active.push({ name: v.name, role: v.role });
    }
  }
  return active;
}

export function setTyping(
  orderId: string,
  actorKey: string,
  info: { name: string; role: string; isTyping: boolean },
): { name: string; role: string }[] {
  const bus = getBus();
  let map = bus.typing.get(orderId);
  if (!map) {
    map = new Map();
    bus.typing.set(orderId, map);
  }
  if (info.isTyping) {
    map.set(actorKey, {
      name: info.name,
      role: info.role,
      expiresAt: Date.now() + 4500,
    });
  } else {
    map.delete(actorKey);
  }
  const active = getTyping(orderId);
  emitOrderEvent(orderId, { type: "typing", orderId, typers: active });
  return active;
}

export function getPresence(orderId: string): { name: string; role: string }[] {
  const bus = getBus();
  const map = bus.presence.get(orderId);
  if (!map) return [];
  const cutoff = Date.now() - 45_000;
  const online: { name: string; role: string }[] = [];
  for (const [k, v] of map) {
    if (v.lastSeenAt < cutoff) {
      map.delete(k);
    } else {
      online.push({ name: v.name, role: v.role });
    }
  }
  return online;
}

export function touchPresence(
  orderId: string,
  actorKey: string,
  info: { name: string; role: string },
): { name: string; role: string }[] {
  const bus = getBus();
  let map = bus.presence.get(orderId);
  if (!map) {
    map = new Map();
    bus.presence.set(orderId, map);
  }
  map.set(actorKey, {
    name: info.name,
    role: info.role,
    lastSeenAt: Date.now(),
  });
  const online = getPresence(orderId);
  emitOrderEvent(orderId, { type: "presence", orderId, online });
  return online;
}
