"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookmarkPlus, Check, Copy, Scale } from "lucide-react";
import { FAVORITES_KEY, read, setCompare, setFavorites } from "@/lib/client-store";

interface StackToolRef {
  slug: string;
  name: string;
  url: string;
}

export function SharedStackActions({
  stackId,
  title,
  tools,
}: {
  stackId: string;
  title: string;
  tools: StackToolRef[];
}) {
  const router = useRouter();
  const [cloned, setCloned] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);
  const slugs = tools.map((t) => t.slug);

  function cloneToShortlist() {
    if (slugs.length === 0) return;
    const existing = read(FAVORITES_KEY);
    setFavorites([...slugs, ...existing]);
    setCloned(true);
    setTimeout(() => setCloned(false), 2500);
  }

  function compareTopFour() {
    if (slugs.length === 0) return;
    setCompare(slugs.slice(0, 4));
    router.push("/compare");
  }

  async function copyMarkdownStack() {
    const shareUrl = `${window.location.origin}/stacks/shared/${stackId}`;
    const md = [
      `### ${title}`,
      ...tools.map((t) => `- [${t.name}](${t.url})`),
      "",
      `Lihat di [AktifKoding](${shareUrl})`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(md);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={cloneToShortlist}
        disabled={slugs.length === 0}
        className="btn-primary !py-1.5 text-xs"
      >
        {cloned ? <Check className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
        {cloned ? "Ditambahkan ke Shortlist!" : "Clone ke Shortlist"}
      </button>
      {slugs.length >= 2 && (
        <button
          type="button"
          onClick={compareTopFour}
          className="btn-secondary !py-1.5 text-xs"
        >
          <Scale className="h-3.5 w-3.5" />
          Bandingkan {Math.min(4, slugs.length)} Tools
        </button>
      )}
      <button
        type="button"
        onClick={copyMarkdownStack}
        disabled={slugs.length === 0}
        className="btn-secondary !py-1.5 text-xs"
      >
        {copiedMd ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
        {copiedMd ? "Markdown tersalin!" : "Salin Stack Markdown"}
      </button>
    </div>
  );
}
