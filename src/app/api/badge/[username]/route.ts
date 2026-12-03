import { NextRequest } from "next/server";
import { getPublicDeveloperProfile } from "@/lib/developer-profile";

export const runtime = "nodejs";

function escapeXml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c] ?? c,
  );
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;
  const profile = await getPublicDeveloperProfile(username);
  const label = "AktifKoding Stack";
  const value = profile
    ? `${profile.stackTools.length} tools · @${profile.username}`
    : "Verified Developer";

  const labelW = label.length * 6.8 + 16;
  const valW = value.length * 6.6 + 16;
  const totalW = Math.round(labelW + valW);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="22" role="img" aria-label="${escapeXml(label)}: ${escapeXml(value)}">
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#fff" stop-opacity=".1"/>
    <stop offset="1" stop-opacity=".1"/>
  </linearGradient>
  <clipPath id="r"><rect width="${totalW}" height="22" rx="4" fill="#fff"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="${Math.round(labelW)}" height="22" fill="#18181b"/>
    <rect x="${Math.round(labelW)}" width="${Math.round(valW)}" height="22" fill="#4f46e5"/>
    <rect width="${totalW}" height="22" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">
    <text x="${Math.round(labelW / 2)}" y="15">${escapeXml(label)}</text>
    <text x="${Math.round(labelW + valW / 2)}" y="15">${escapeXml(value)}</text>
  </g>
</svg>`;

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
