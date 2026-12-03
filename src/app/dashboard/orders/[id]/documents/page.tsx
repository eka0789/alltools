import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CheckCircle2, FileCheck2, ShieldCheck } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { resolveOrderAccess } from "@/lib/project-orders/access";
import { getServiceCategory } from "@/lib/project-orders/constants";
import { getMilestoneSummary } from "@/lib/project-orders/milestones";
import { getProjectOrderDetail } from "@/lib/project-orders/service";
import { formatRupiah } from "@/lib/project-orders/validation";
import { PrintInvoiceButton } from "@/app/account/invoice/[invoice]/print-button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dokumen Legal Proyek — SPK / NDA & BAST",
  robots: { index: false },
};

export default async function ProjectLegalDocumentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const docType = sp.type === "bast" ? "bast" : "spk";

  const user = await getSessionUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/dashboard/orders/${id}/documents?type=${docType}`)}`);
  }

  const access = await resolveOrderAccess(id, { user, admin: null });
  if (!access) notFound();

  const [detail, milestoneSummary] = await Promise.all([
    getProjectOrderDetail(id, access.viewer),
    getMilestoneSummary(id),
  ]);
  if (!detail) notFound();

  const { order, quotations } = detail;
  const approvedQuotation = quotations.find((q) => q.status === "approved") ?? null;
  const categoryDef = getServiceCategory(order.serviceCategory);
  const spkAvailable = Boolean(approvedQuotation || order.approvedBudgetIdr !== null);
  const bastAvailable = order.status === "completed";

  const effectiveAmount = order.approvedBudgetIdr ?? approvedQuotation?.totalAmountIdr ?? 0;
  const issuedDate = new Date(
    docType === "bast" ? order.updatedAt : approvedQuotation?.respondedAt ?? order.createdAt,
  ).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const isLocked = (docType === "spk" && !spkAvailable) || (docType === "bast" && !bastAvailable);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 print:max-w-none print:p-0">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-3">
          <Link
            href={`/dashboard/orders/${order.id}`}
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Detail Proyek
          </Link>
          <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5 text-xs">
            <Link
              href={`/dashboard/orders/${order.id}/documents?type=spk`}
              className={`rounded-md px-2.5 py-1 font-medium ${
                docType === "spk" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
              }`}
            >
              SPK &amp; NDA Ringkas
            </Link>
            <Link
              href={`/dashboard/orders/${order.id}/documents?type=bast`}
              className={`rounded-md px-2.5 py-1 font-medium ${
                docType === "bast" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
              }`}
            >
              BAST Serah Terima
            </Link>
          </div>
        </div>
        {!isLocked && <PrintInvoiceButton />}
      </div>

      {isLocked ? (
        <div className="card space-y-3 p-6 text-sm">
          <p className="font-semibold">
            {docType === "spk"
              ? "SPK & NDA Belum Tersedia"
              : "Berita Acara Serah Terima (BAST) Belum Tersedia"}
          </p>
          <p className="text-xs text-muted-foreground">
            {docType === "spk"
              ? "Dokumen Surat Perjanjian Kerja & NDA Ringkas otomatis terbuka setelah Anda menyetujui penawaran resmi (quotation)."
              : "Dokumen BAST otomatis diterbitkan setelah status proyek mencapai Completed."}
          </p>
          <Link href={`/dashboard/orders/${order.id}`} className="btn-secondary inline-flex text-xs">
            Kembali ke Detail Proyek
          </Link>
        </div>
      ) : docType === "spk" ? (
        <article className="card space-y-6 p-8 text-sm leading-relaxed print:border-0 print:shadow-none">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
                <ShieldCheck className="h-4 w-4" />
                Dokumen Perjanjian &amp; Kerahasiaan
              </p>
              <h1 className="mt-1 text-xl font-bold tracking-tight">
                SURAT PERJANJIAN KERJA &amp; NDA RINGKAS
              </h1>
              <p className="text-xs text-muted-foreground">
                Nomor Referensi: SPK-{order.orderNumber} · Tanggal: {issuedDate}
              </p>
            </div>
            <div className="text-right text-xs">
              <p className="font-bold">AktifKoding Engineering</p>
              <p className="text-muted-foreground">aktifkoding.biz.id</p>
            </div>
          </header>

          <section className="grid gap-4 rounded-xl border border-border bg-muted/20 p-4 text-xs sm:grid-cols-2">
            <div>
              <p className="font-semibold uppercase tracking-wider text-muted-foreground">
                Pihak Pertama (Pelaksana)
              </p>
              <p className="mt-1 font-semibold text-foreground">Tim AktifKoding</p>
              <p className="text-muted-foreground">Layanan Pengembangan &amp; Konsultasi IT</p>
            </div>
            <div>
              <p className="font-semibold uppercase tracking-wider text-muted-foreground">
                Pihak Kedua (Klien)
              </p>
              <p className="mt-1 font-semibold text-foreground">{order.contactName}</p>
              <p className="text-muted-foreground">
                {order.contactEmail}
                {order.companyName ? ` · ${order.companyName}` : ""}
              </p>
            </div>
          </section>

          <section className="space-y-2 text-xs">
            <h2 className="text-sm font-bold text-foreground">1. Ruang Lingkup Pekerjaan</h2>
            <p>
              Pihak Pertama sepakat mengerjakan proyek{" "}
              <strong>{order.projectName}</strong> ({categoryDef?.label ?? order.serviceCategory})
              dengan rincian sebagai berikut:
            </p>
            <div className="rounded-lg border border-border bg-background/60 p-3.5">
              <p>
                <strong>Ringkasan Scope:</strong>{" "}
                {approvedQuotation?.scopeOfWork || order.shortDescription}
              </p>
              {approvedQuotation?.deliverables && (
                <p className="mt-1.5">
                  <strong>Deliverable:</strong> {approvedQuotation.deliverables}
                </p>
              )}
              <p className="mt-1.5">
                <strong>Nilai Kontrak Disetujui:</strong>{" "}
                <span className="font-mono font-semibold">{formatRupiah(effectiveAmount)}</span> ·{" "}
                <strong>Estimasi Durasi:</strong>{" "}
                {approvedQuotation?.estimatedDuration || "Sesuai kesepakatan timeline"} ·{" "}
                <strong>Kuota Revisi:</strong> {milestoneSummary.revisionLimit}×
              </p>
            </div>
          </section>

          <section className="space-y-2 text-xs">
            <h2 className="text-sm font-bold text-foreground">
              2. Perjanjian Kerahasiaan (Non-Disclosure Agreement)
            </h2>
            <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
              <li>
                Seluruh dokumen spesifikasi, kode sumber, kredensial akses, aset desain, dan data
                bisnis milik Pihak Kedua yang dibagikan melalui platform AktifKoding bersifat
                rahasia dan tidak boleh disebarluaskan kepada pihak ketiga tanpa izin tertulis.
              </li>
              <li>
                Kewajiban kerahasiaan tetap berlaku selama proses pengerjaan maupun setelah proyek
                dinyatakan selesai.
              </li>
            </ul>
          </section>

          <section className="space-y-2 text-xs">
            <h2 className="text-sm font-bold text-foreground">
              3. Hak Kekayaan Intelektual &amp; Pembayaran
            </h2>
            <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
              <li>
                Hak cipta atas kode sumber dan hasil karya khusus proyek beralih sepenuhnya kepada
                Pihak Kedua setelah seluruh kewajiban pembayaran lunas terverifikasi.
              </li>
              <li>
                Skema pembayaran mengikuti ketentuan quotation:{" "}
                {approvedQuotation?.paymentTerms || "DP & Pelunasan melalui DOKU Checkout"}.
              </li>
            </ul>
          </section>

          <footer className="grid gap-6 border-t border-border pt-6 text-xs sm:grid-cols-2">
            <div>
              <p className="text-muted-foreground">Disetujui Secara Digital oleh Klien,</p>
              <p className="mt-6 font-semibold text-foreground">{order.contactName}</p>
              <p className="text-[11px] text-muted-foreground">{order.contactEmail}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-muted-foreground">Pelaksana Proyek,</p>
              <p className="mt-6 font-semibold text-foreground">Tim AktifKoding</p>
              <p className="text-[11px] text-muted-foreground">Terverifikasi Sistem · #{order.orderNumber}</p>
            </div>
          </footer>
        </article>
      ) : (
        <article className="card space-y-6 p-8 text-sm leading-relaxed print:border-0 print:shadow-none">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-500">
                <FileCheck2 className="h-4 w-4" />
                Dokumen Penyelesaian Resmi
              </p>
              <h1 className="mt-1 text-xl font-bold tracking-tight">
                BERITA ACARA SERAH TERIMA (BAST)
              </h1>
              <p className="text-xs text-muted-foreground">
                Nomor Referensi: BAST-{order.orderNumber} · Tanggal Serah Terima: {issuedDate}
              </p>
            </div>
            <div className="text-right text-xs">
              <p className="font-bold">AktifKoding Engineering</p>
              <p className="text-muted-foreground">aktifkoding.biz.id</p>
            </div>
          </header>

          <p className="text-xs text-muted-foreground">
            Pada tanggal <strong>{issuedDate}</strong>, Tim AktifKoding selaku Pelaksana telah
            menyelesaikan dan menyerahkan seluruh hasil pekerjaan proyek{" "}
            <strong className="text-foreground">{order.projectName}</strong> (#{order.orderNumber})
            kepada Klien <strong className="text-foreground">{order.contactName}</strong> (
            {order.contactEmail}).
          </p>

          <section className="space-y-2 text-xs">
            <h2 className="text-sm font-bold text-foreground">Ringkasan Deliverable</h2>
            {milestoneSummary.milestones.length > 0 ? (
              <ul className="space-y-2">
                {milestoneSummary.milestones.map((m, idx) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between rounded-lg border border-border bg-background/60 px-3 py-2"
                  >
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      <span>
                        #{idx + 1} {m.title}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] uppercase text-muted-foreground">
                      {m.status}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded-lg border border-border bg-background/60 p-3.5">
                <p>
                  <strong>Deliverable:</strong>{" "}
                  {approvedQuotation?.deliverables || order.shortDescription}
                </p>
              </div>
            )}
          </section>

          <section className="grid gap-3 rounded-xl border border-border bg-muted/20 p-4 text-xs sm:grid-cols-3">
            <div>
              <p className="text-muted-foreground">Nilai Proyek</p>
              <p className="mt-1 font-mono font-bold text-foreground">
                {effectiveAmount > 0 ? formatRupiah(effectiveAmount) : "Sesuai kesepakatan"}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Status Pembayaran</p>
              <p className="mt-1 font-semibold uppercase text-foreground">{order.paymentStatus}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Revisi Terpakai</p>
              <p className="mt-1 font-mono font-semibold text-foreground">
                {milestoneSummary.revisionsUsed}/{milestoneSummary.revisionLimit}
              </p>
            </div>
          </section>

          <p className="text-xs text-muted-foreground">
            Dengan diterbitkannya Berita Acara Serah Terima ini, proyek dinyatakan selesai
            (Completed) dan seluruh file/deliverable dapat diakses melalui ruang kerja proyek klien.
          </p>

          <footer className="grid gap-6 border-t border-border pt-6 text-xs sm:grid-cols-2">
            <div>
              <p className="text-muted-foreground">Diterima oleh Klien,</p>
              <p className="mt-6 font-semibold text-foreground">{order.contactName}</p>
              <p className="text-[11px] text-muted-foreground">{order.contactEmail}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-muted-foreground">Diserahkan oleh Pelaksana,</p>
              <p className="mt-6 font-semibold text-foreground">Tim AktifKoding</p>
              <p className="text-[11px] text-muted-foreground">BAST-{order.orderNumber}</p>
            </div>
          </footer>
        </article>
      )}
    </div>
  );
}
