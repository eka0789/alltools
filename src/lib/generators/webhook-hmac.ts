export type WebhookMode = "raw" | "doku";

export function buildDokuStringToSign(params: {
  clientId: string;
  requestId: string;
  requestTimestamp: string;
  requestTarget: string;
  digestBase64: string;
}): string {
  return [
    `Client-Id:${params.clientId.trim()}`,
    `Request-Id:${params.requestId.trim()}`,
    `Request-Timestamp:${params.requestTimestamp.trim()}`,
    `Request-Target:${params.requestTarget.trim()}`,
    `Digest:${params.digestBase64}`,
  ].join("\n");
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

export async function sha256Base64(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
  return bytesToBase64(new Uint8Array(digest));
}

export async function hmacSha256(
  secret: string,
  message: string,
): Promise<{ hex: string; base64: string }> {
  const enc = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sigBuffer = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    enc.encode(message),
  );
  const bytes = new Uint8Array(sigBuffer);
  return {
    hex: bytesToHex(bytes),
    base64: bytesToBase64(bytes),
  };
}
