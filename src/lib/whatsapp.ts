export function normalizeIndonesianPhone(raw: string): string | null {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits || digits.length < 9 || digits.length > 16) return null;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

export function whatsappProvider(): "fonnte" | "wablas" | "meta_cloud" | "webhook" | null {
  const p = process.env.WHATSAPP_PROVIDER?.trim().toLowerCase();
  if (p === "fonnte" || p === "wablas" || p === "meta_cloud" || p === "webhook") return p;
  if (process.env.WHATSAPP_API_TOKEN?.trim()) return "fonnte";
  if (process.env.WHATSAPP_WEBHOOK_URL?.trim()) return "webhook";
  return null;
}

export function whatsappConfigured(): boolean {
  const provider = whatsappProvider();
  if (!provider) return false;
  if (provider === "webhook") return Boolean(process.env.WHATSAPP_WEBHOOK_URL?.trim());
  if (provider === "meta_cloud") {
    return Boolean(
      process.env.WHATSAPP_API_TOKEN?.trim() && process.env.WHATSAPP_PHONE_ID?.trim(),
    );
  }
  return Boolean(process.env.WHATSAPP_API_TOKEN?.trim());
}

export async function sendWhatsappMessage(input: {
  to: string;
  text: string;
}): Promise<{ ok: boolean; error?: string }> {
  const phone = normalizeIndonesianPhone(input.to);
  if (!phone) return { ok: false, error: "invalid-phone" };
  const provider = whatsappProvider();
  if (!provider || !whatsappConfigured()) {
    return { ok: false, error: "whatsapp-not-configured" };
  }

  const token = process.env.WHATSAPP_API_TOKEN?.trim() ?? "";
  try {
    if (provider === "fonnte") {
      const apiUrl = process.env.WHATSAPP_API_URL?.trim() || "https://api.fonnte.com/send";
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { Authorization: token, "Content-Type": "application/json" },
        body: JSON.stringify({ target: phone, message: input.text }),
        signal: AbortSignal.timeout(10_000),
      });
      return res.ok ? { ok: true } : { ok: false, error: `fonnte-${res.status}` };
    }

    if (provider === "wablas") {
      const apiUrl =
        process.env.WHATSAPP_API_URL?.trim() || "https://pati.wablas.com/api/send-message";
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { Authorization: token, "Content-Type": "application/json" },
        body: JSON.stringify({ phone, message: input.text }),
        signal: AbortSignal.timeout(10_000),
      });
      return res.ok ? { ok: true } : { ok: false, error: `wablas-${res.status}` };
    }

    if (provider === "meta_cloud") {
      const phoneId = process.env.WHATSAPP_PHONE_ID?.trim() ?? "";
      const res = await fetch(
        `https://graph.facebook.com/v20.0/${encodeURIComponent(phoneId)}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: phone,
            type: "text",
            text: { body: input.text.slice(0, 4096) },
          }),
          signal: AbortSignal.timeout(10_000),
        },
      );
      return res.ok ? { ok: true } : { ok: false, error: `meta-${res.status}` };
    }

    const webhookUrl = process.env.WHATSAPP_WEBHOOK_URL?.trim() ?? "";
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ to: phone, text: input.text }),
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok ? { ok: true } : { ok: false, error: `webhook-${res.status}` };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "whatsapp-network" };
  }
}
