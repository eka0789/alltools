"use client";

import { useRef, useState } from "react";
import {
  FileArchive,
  FileText,
  Film,
  Image as ImageIcon,
  ShieldAlert,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  ALLOWED_UPLOAD_EXTENSIONS,
  formatBytes,
  MAX_FILE_SIZE_BYTES,
  MAX_ORDER_ATTACHMENTS,
  MAX_VIDEO_SIZE_BYTES,
} from "@/lib/project-orders/constants";

export interface StagedAttachmentItem {
  id: string;
  uploadToken: string;
  category: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

interface AttachmentUploaderProps {
  items: StagedAttachmentItem[];
  onChange: (items: StagedAttachmentItem[]) => void;
  maxFiles?: number;
  scope?: "staged" | "message";
  defaultCategory?: "reference" | "screenshot" | "requirement" | "archive";
  allowCategorySelect?: boolean;
  compact?: boolean;
}

const CATEGORIES = [
  { id: "reference", label: "File Referensi" },
  { id: "screenshot", label: "Screenshot / Error" },
  { id: "requirement", label: "Dokumen Requirement" },
  { id: "archive", label: "Source Code / Archive" },
] as const;

function fileIcon(mime: string) {
  if (mime.startsWith("image/")) return <ImageIcon className="h-4 w-4 text-accent" />;
  if (mime.startsWith("video/")) return <Film className="h-4 w-4 text-accent" />;
  if (mime.includes("zip")) return <FileArchive className="h-4 w-4 text-accent" />;
  return <FileText className="h-4 w-4 text-accent" />;
}

export function AttachmentUploader({
  items,
  onChange,
  maxFiles = MAX_ORDER_ATTACHMENTS,
  scope = "staged",
  defaultCategory = "reference",
  allowCategorySelect = true,
  compact = false,
}: AttachmentUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<string>(defaultCategory);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState<{ name: string; progress: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  function uploadWithProgress(file: File): Promise<StagedAttachmentItem> {
    return new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", category);
      formData.append("scope", scope);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/project-orders/upload");
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) {
          const pct = Math.round((ev.loaded / ev.total) * 100);
          setUploading({ name: file.name, progress: pct });
        }
      };
      xhr.onload = () => {
        try {
          const data = JSON.parse(xhr.responseText || "{}");
          if (xhr.status >= 200 && xhr.status < 300 && data.id) {
            resolve({
              id: data.id,
              uploadToken: data.uploadToken,
              category: data.category,
              originalName: data.originalName,
              mimeType: data.mimeType,
              sizeBytes: data.sizeBytes,
            });
          } else {
            reject(new Error(data.error || `Gagal mengunggah ${file.name}.`));
          }
        } catch {
          reject(new Error(`Gagal memproses respons upload ${file.name}.`));
        }
      };
      xhr.onerror = () => reject(new Error(`Koneksi terputus saat mengunggah ${file.name}.`));
      xhr.send(formData);
    });
  }

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    const remaining = maxFiles - items.length;
    if (remaining <= 0) {
      setError(`Maksimal ${maxFiles} file lampiran.`);
      return;
    }

    const nextItems = [...items];
    const files = Array.from(fileList).slice(0, remaining);

    for (const file of files) {
      const ext = file.name.includes(".")
        ? `.${file.name.split(".").pop()?.toLowerCase()}`
        : "";
      if (!ALLOWED_UPLOAD_EXTENSIONS.includes(ext as (typeof ALLOWED_UPLOAD_EXTENSIONS)[number])) {
        setError(`Ekstensi "${ext || "?"}" tidak didukung untuk file ${file.name}.`);
        continue;
      }
      const isVideo = ext === ".mp4" || ext === ".webm";
      const limit = isVideo ? MAX_VIDEO_SIZE_BYTES : MAX_FILE_SIZE_BYTES;
      if (file.size > limit) {
        setError(
          `Ukuran "${file.name}" melebihi batas ${Math.round(limit / (1024 * 1024))} MB.`,
        );
        continue;
      }

      try {
        setUploading({ name: file.name, progress: 5 });
        const uploaded = await uploadWithProgress(file);
        nextItems.push(uploaded);
        onChange([...nextItems]);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal mengunggah file.");
      } finally {
        setUploading(null);
      }
    }

    if (inputRef.current) inputRef.current.value = "";
  }

  async function handleRemove(item: StagedAttachmentItem) {
    onChange(items.filter((i) => i.id !== item.id));
    try {
      await fetch(
        `/api/project-orders/upload?id=${encodeURIComponent(item.id)}&token=${encodeURIComponent(item.uploadToken)}`,
        { method: "DELETE" },
      );
    } catch {
      // best effort cleanup
    }
  }

  return (
    <div className="space-y-3">
      {allowCategorySelect && !compact && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Jenis file:</span>
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
                category === c.id
                  ? "border-accent bg-accent-soft font-medium text-accent"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-xl border-2 border-dashed transition-colors ${
          compact ? "p-3" : "p-6"
        } text-center ${
          dragging
            ? "border-accent bg-accent-soft/40"
            : "border-border bg-card/60 hover:border-accent/50"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ALLOWED_UPLOAD_EXTENSIONS.join(",")}
          onChange={(e) => void handleFiles(e.target.files)}
          className="hidden"
        />
        <UploadCloud
          className={`mx-auto text-accent ${compact ? "h-5 w-5" : "h-8 w-8"}`}
          aria-hidden
        />
        <p className={`mt-2 font-medium text-foreground ${compact ? "text-xs" : "text-sm"}`}>
          Seret & lepas file ke sini, atau{" "}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="text-accent underline-offset-2 hover:underline"
          >
            pilih file dari perangkat
          </button>
        </p>
        {!compact && (
          <p className="mt-1 text-xs text-muted-foreground">
            Mendukung PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, TXT, ZIP, PNG/JPG/WEBP, MP4/WEBM. Maks
            10 MB/file (20 MB video) · hingga {maxFiles} file.
          </p>
        )}
      </div>

      {uploading && (
        <div className="rounded-lg border border-accent/30 bg-accent-soft/30 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="truncate font-medium">Mengunggah {uploading.name}...</span>
            <span className="font-mono text-accent">{uploading.progress}%</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-accent transition-all duration-150"
              style={{ width: `${uploading.progress}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </p>
      )}

      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {fileIcon(item.mimeType)}
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{item.originalName}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatBytes(item.sizeBytes)} · {item.mimeType}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleRemove(item)}
                aria-label={`Hapus ${item.originalName}`}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {!compact && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-200/90">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p>
            <strong>Catatan Keamanan:</strong> Jangan mengunggah password, API key, private key,
            credential database, atau informasi rahasia. Gunakan mekanisme akses aman yang
            disepakati saat proses pengerjaan. Seluruh file disimpan secara privat dan hanya dapat
            diakses melalui tautan bertanda tangan (signed URL).
          </p>
        </div>
      )}
    </div>
  );
}
