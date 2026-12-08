import Link from "next/link";
import { redirect } from "next/navigation";
import { Archive, CheckCircle2, Mail, RotateCcw } from "lucide-react";
import { getAdminIdentity, roleCan } from "@/lib/admin";
import { listContactMessages } from "@/lib/contact";
import { formatDate } from "@/lib/slug";
import { saveContactNotesAction, setContactStatusAction } from "./actions";

export const dynamic = "force-dynamic";

const TABS = [
  { key: "open", label: "Open" },
  { key: "replied", label: "Replied" },
  { key: "archived", label: "Archived" },
  { key: "all", label: "Semua" },
] as const;

const TOPIC_LABEL: Record<string, string> = {
  general: "Umum",
  project: "Proyek",
  billing: "Billing",
  bug: "Bug / Data",
  partnership: "Sponsor",
};

export default async function AdminContactPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const identity = await getAdminIdentity();
  if (!identity) redirect("/admin");
  if (!roleCan(identity.role, "moderate")) redirect("/admin?error=forbidden");

  const sp = await searchParams;
  const status = String(sp.status ?? "open");
  const { rows, counts } = await listContactMessages(status);

  return (
    <div className="py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Contact Inbox</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pesan masuk dari halaman publik <code>/contact</code>.
          </p>
        </div>
        <Link href="/contact" className="btn-secondary text-xs">
          Lihat halaman /contact
        </Link>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {TABS.map((tab) => (
          <Link
            key={tab.key}
            href={`/admin/contact?status=${tab.key}`}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              status === tab.key
                ? "bg-accent text-accent-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
            {tab.key !== "all" && ` (${counts[tab.key]})`}
          </Link>
        ))}
      </div>

      {sp.saved === "1" && (
        <p className="mt-4 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-xs text-success">
          Status pesan kontak diperbarui.
        </p>
      )}

      {rows.length === 0 ? (
        <p className="card mt-5 p-5 text-sm text-muted-foreground">
          Belum ada pesan kontak pada status ini.
        </p>
      ) : (
        <ul className="mt-5 space-y-3">
          {rows.map((msg) => (
            <li key={msg.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent">
                      {TOPIC_LABEL[msg.topic] ?? msg.topic}
                    </span>
                    <span className="text-sm font-semibold text-foreground">{msg.name}</span>
                    <a
                      href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: AktifKoding (${TOPIC_LABEL[msg.topic] ?? msg.topic})`)}`}
                      className="text-xs text-accent hover:underline"
                    >
                      {msg.email}
                    </a>
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      {msg.status}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                    {msg.message}
                  </p>
                  <p className="mt-2 text-[10px] text-muted-foreground/70">
                    Dikirim: {formatDate(msg.createdAt)}
                    {msg.repliedAt ? ` · Dibalas: ${formatDate(msg.repliedAt)}` : ""}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <a
                    href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: AktifKoding (${TOPIC_LABEL[msg.topic] ?? msg.topic})`)}`}
                    className="btn-secondary !px-2.5 !py-1 text-xs"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Balas Email
                  </a>
                  {msg.status !== "replied" && (
                    <form action={setContactStatusAction}>
                      <input type="hidden" name="id" value={msg.id} />
                      <input type="hidden" name="status" value="replied" />
                      <button type="submit" className="btn-secondary !px-2.5 !py-1 text-xs">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark Replied
                      </button>
                    </form>
                  )}
                  {msg.status !== "archived" ? (
                    <form action={setContactStatusAction}>
                      <input type="hidden" name="id" value={msg.id} />
                      <input type="hidden" name="status" value="archived" />
                      <button type="submit" className="btn-secondary !px-2.5 !py-1 text-xs">
                        <Archive className="h-3.5 w-3.5" />
                        Archive
                      </button>
                    </form>
                  ) : (
                    <form action={setContactStatusAction}>
                      <input type="hidden" name="id" value={msg.id} />
                      <input type="hidden" name="status" value="open" />
                      <button type="submit" className="btn-secondary !px-2.5 !py-1 text-xs">
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reopen
                      </button>
                    </form>
                  )}
                </div>
              </div>

              <form
                action={saveContactNotesAction}
                className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3"
              >
                <input type="hidden" name="id" value={msg.id} />
                <input
                  name="internalNotes"
                  defaultValue={msg.internalNotes ?? ""}
                  placeholder="Catatan internal tindak lanjut..."
                  className="input min-w-[220px] flex-1 !py-1 text-xs"
                />
                <button type="submit" className="btn-secondary !px-2.5 !py-1 text-xs">
                  Simpan catatan
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
