import { NextRequest, NextResponse } from "next/server";
import { buildProjectBlueprint } from "@/lib/chat/project-advisor";
import { llmEnabled } from "@/lib/chat/llm";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function maybeRefineSummary(idea: string, fallback: string, stack: string[]): Promise<string> {
  if (!llmEnabled()) return fallback;
  const apiKey = process.env.LLM_API_KEY ?? process.env.OPENAI_API_KEY ?? "";
  const baseUrl = (process.env.LLM_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.LLM_MODEL ?? "gpt-4o-mini";

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      signal: AbortSignal.timeout(12_000),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.35,
        max_tokens: 280,
        messages: [
          {
            role: "system",
            content:
              "Kamu adalah Principal Software Architect AktifKoding. Jelaskan ringkas arsitektur teknis (maks 90 kata, Bahasa Indonesia polos tanpa markdown heading) berdasarkan stack yang dipilih.",
          },
          {
            role: "user",
            content: `Ide proyek: ${idea}\nStack terpilih: ${stack.join(", ")}\nRingkasan awal: ${fallback}`,
          },
        ],
      }),
    });
    if (!res.ok) return fallback;
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text || text.length < 20 || text.length > 900) return fallback;
    return text;
  } catch {
    return fallback;
  }
}

export async function POST(req: NextRequest) {
  const limiter = rateLimit(`chat-advisor:${clientIp(req)}`, 15, 60_000);
  if (!limiter.ok) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba lagi sebentar." },
      { status: 429 },
    );
  }

  let idea = "";
  try {
    const body = (await req.json()) as { idea?: unknown };
    if (typeof body?.idea === "string") idea = body.idea.trim().slice(0, 1000);
  } catch {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  if (idea.length < 8) {
    return NextResponse.json(
      { error: "Ceritakan ide proyek minimal 8 karakter." },
      { status: 400 },
    );
  }

  const blueprint = buildProjectBlueprint(idea);
  const refined = await maybeRefineSummary(
    idea,
    blueprint.architectureSummary,
    blueprint.recommendedStackLabels,
  );

  return NextResponse.json({
    ok: true,
    blueprint: { ...blueprint, architectureSummary: refined },
  });
}
