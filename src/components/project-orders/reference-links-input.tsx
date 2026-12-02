"use client";

import { useState } from "react";
import { ExternalLink, Link2, Plus, Trash2 } from "lucide-react";
import { LINK_TYPES, type LinkTypeId } from "@/lib/project-orders/constants";
import { validateSafeHttpUrl } from "@/lib/project-orders/validation";

export interface ReferenceLinkItem {
  linkType: LinkTypeId;
  label: string;
  url: string;
}

interface ReferenceLinksInputProps {
  items: ReferenceLinkItem[];
  onChange: (items: ReferenceLinkItem[]) => void;
}

export function ReferenceLinksInput({ items, onChange }: ReferenceLinksInputProps) {
  const [linkType, setLinkType] = useState<LinkTypeId>("github");
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  const selectedMeta = LINK_TYPES.find((l) => l.id === linkType) ?? LINK_TYPES[0];

  function handleAdd() {
    setError(null);
    const trimmedUrl = url.trim();
    if (!validateSafeHttpUrl(trimmedUrl)) {
      setError("Masukkan URL yang valid diawali https:// atau http://");
      return;
    }
    onChange([
      ...items,
      {
        linkType,
        label: label.trim() || selectedMeta.label,
        url: trimmedUrl,
      },
    ]);
    setLabel("");
    setUrl("");
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-12">
        <div className="sm:col-span-3">
          <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
            Kategori Link
          </label>
          <select
            value={linkType}
            onChange={(e) => setLinkType(e.target.value as LinkTypeId)}
            className="input h-9 text-xs"
          >
            {LINK_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-3">
          <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
            Label (Opsional)
          </label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Misal: Repo Frontend"
            className="input h-9 text-xs"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
            URL Referensi
          </label>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAdd();
              }
            }}
            placeholder={selectedMeta.placeholder}
            className="input h-9 text-xs"
          />
        </div>
        <div className="flex items-end sm:col-span-2">
          <button
            type="button"
            onClick={handleAdd}
            className="btn-secondary h-9 w-full !px-3 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah
          </button>
        </div>
      </div>

      {error && <p className="text-xs text-rose-400">{error}</p>}

      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((item, idx) => {
            const typeLabel =
              LINK_TYPES.find((t) => t.id === item.linkType)?.label ?? item.linkType;
            return (
              <li
                key={`${item.url}-${idx}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Link2 className="h-4 w-4 shrink-0 text-accent" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                        {typeLabel}
                      </span>
                      <span className="truncate font-medium text-foreground">{item.label}</span>
                    </div>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-[11px] text-accent hover:underline"
                    >
                      <span className="truncate">{item.url}</span>
                      <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onChange(items.filter((_, i) => i !== idx))}
                  aria-label="Hapus link"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
