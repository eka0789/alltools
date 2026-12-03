import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Link2,
  MessageSquare,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { dokuSimulationAllowed } from "@/lib/doku";
import { resolveOrderAccess } from "@/lib/project-orders/access";
import {
  formatBytes,
  getDeadlinePresetLabel,
  getServiceCategory,
} from "@/lib/project-orders/constants";
import { getMilestoneSummary } from "@/lib/project-orders/milestones";
import { getProjectOrderPaymentSummary } from "@/lib/project-orders/payments";
import { getProjectOrderDetail } from "@/lib/project-orders/service";
import { formatRupiah } from "@/lib/project-orders/validation";
import { getOrderTestimonial } from "@/lib/testimonials";
import {
  ActivityTimeline,
  StatusHistoryList,
} from "@/components/project-orders/activity-timeline";
import { LiveChat } from "@/components/project-orders/live-chat";
import { MilestoneTracker } from "@/components/project-orders/milestone-tracker";
import { PaymentPanel } from "@/components/project-orders/payment-panel";
import { QuotationPanel } from "@/components/project-orders/quotation-panel";
import { TestimonialForm } from "@/components/project-orders/testimonial-form";
import {
  OrderProgressIndicator,
  OrderStatusBadge,
  PaymentStatusBadge,
  PriorityBadge,
  ServiceCategoryBadge,
} from "@/components/project-orders/status-badge";

export const dynamic = "force-dynamic";

export default async function ClientOrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await getSessionUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/dashboard/orders/${id}`)}`);
  }

  const access = await resolveOrderAccess(id, { user, admin: null });
  if (!access) notFound();

  const detail = await getProjectOrderDetail(id, access.viewer);
  if (!detail) notFound();

  const { order, requirements, attachments, links, quotations, assignments, statusHistories, activityLogs, conversation } =
    detail;
  const approvedQuotation = quotations.find((q) => q.status === "approved") ?? null;
  const targetBudget = order.approvedBudgetIdr ?? approvedQuotation?.totalAmountIdr ?? null;
  const [paymentSummary, milestoneSummary, existingTestimonial] = await Promise.all([
    getProjectOrderPaymentSummary(order.id, targetBudget),
    getMilestoneSummary(order.id),
    order.status === "completed" ? getOrderTestimonial(order.id) : Promise.resolve(null),
  ]);
  const categoryDef = getServiceCategory(order.serviceCategory);
  const justCreated = sp.created === "1";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/dashboard/orders"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Daftar Order
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-sm font-bold text-accent">
              #{order.orderNumber}
            </span>
            <h1 className="text-2xl font-bold tracking-tight">{order.projectName}</h1>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} />
            <PriorityBadge priority={order.priority} />
            <ServiceCategoryBadge category={order.serviceCategory} />
            {order.serviceSubcategory && (
              <span className="tag-badge">{order.serviceSubcategory}</span>
            )}
          </div>
        </div>

        <Link
          href={`/dashboard/orders/${order.id}/chat`}
          className="btn-primary glow-accent text-xs"
        >
          <MessageSquare className="h-4 w-4" />
          Buka Live Chat Fullscreen
          {conversation && conversation.unreadCount > 0 && (
            <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px]">
              {conversation.unreadCount}
            </span>
          )}
        </Link>
      </div>

      {justCreated && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <div>
              <p className="font-semibold text-emerald-300">
                Pengajuan proyek berhasil dikirim!
              </p>
              <p className="mt-0.5 text-muted-foreground">
                Ruang diskusi live chat sudah siap. Anda dapat langsung mengirim pesan atau dokumen
                tambahan ke tim developer kami.
              </p>
            </div>
          </div>
          <Link
            href={`/dashboard/orders/${order.id}/chat`}
            className="btn-primary !px-3 !py-1.5 text-xs"
          >
            Mulai Diskusi →
          </Link>
        </div>
      )}

      {/* Progress Indicator */}
      <section className="card p-5">
        <OrderProgressIndicator status={order.status} />
      </section>

      {/* Key Overview Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="card p-4 text-xs">
          <p className="text-muted-foreground">Budget Awal Diajukan</p>
          <p className="mt-1 font-mono text-lg font-bold text-foreground">
            {order.isBudgetFlexible || order.initialBudgetIdr === null
              ? "Fleksibel"
              : formatRupiah(order.initialBudgetIdr)}
          </p>
          {order.approvedBudgetIdr !== null && (
            <p className="mt-1 text-[11px] text-emerald-400">
              Disetujui: {formatRupiah(order.approvedBudgetIdr)}
            </p>
          )}
        </div>

        <div className="card p-4 text-xs">
          <p className="flex items-center gap-1.5 text-muted-foreground">
            <Calendar className="h-3.5 w-3.5 text-accent" />
            Target Deadline
          </p>
          <p className="mt-1 text-sm font-semibold text-foreground">
            {order.confirmedDeadlineDate
              ? new Date(order.confirmedDeadlineDate).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })
              : order.deadlineDate
                ? new Date(order.deadlineDate).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })
                : getDeadlinePresetLabel(order.deadlinePreset)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {order.confirmedDeadlineDate ? "Dikonfirmasi tim" : "Estimasi awal klien"}
          </p>
        </div>

        <div className="card p-4 text-xs">
          <p className="flex items-center gap-1.5 text-muted-foreground">
            <UserCheck className="h-3.5 w-3.5 text-accent" />
            Developer yang Menangani
          </p>
          <p className="mt-1 text-sm font-semibold text-foreground">
            {assignments.length > 0
              ? assignments.map((a) => a.developerName).join(", ")
              : "Tim AktifKoding (Sedang Review)"}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Layanan: {categoryDef?.label ?? order.serviceCategory}
          </p>
        </div>
      </div>

      {/* Quotation Section */}
      <QuotationPanel
        orderId={order.id}
        initialBudgetIdr={order.initialBudgetIdr}
        isBudgetFlexible={order.isBudgetFlexible}
        quotations={quotations}
        isCustomer
      />

      {/* Legal Documents (SPK/NDA & BAST) */}
      {(approvedQuotation || order.approvedBudgetIdr !== null || order.status === "completed") && (
        <section className="card flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <ShieldCheck className="h-4 w-4 text-accent" />
              Dokumen Legal &amp; Serah Terima (PDF)
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Cetak atau simpan sebagai PDF untuk arsip perusahaan Anda.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            {(approvedQuotation || order.approvedBudgetIdr !== null) && (
              <Link
                href={`/dashboard/orders/${order.id}/documents?type=spk`}
                className="btn-secondary !py-1.5"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                SPK &amp; NDA Ringkas
              </Link>
            )}
            {order.status === "completed" && (
              <Link
                href={`/dashboard/orders/${order.id}/documents?type=bast`}
                className="btn-primary !py-1.5"
              >
                <FileCheck2 className="h-3.5 w-3.5" />
                Berita Acara Serah Terima (BAST)
              </Link>
            )}
          </div>
        </section>
      )}

      {/* DOKU Payment & Project Invoice */}
      <PaymentPanel
        orderId={order.id}
        approvedBudgetIdr={paymentSummary.approvedBudgetIdr}
        totalPaidIdr={paymentSummary.totalPaidIdr}
        remainingIdr={paymentSummary.remainingIdr}
        suggestedDpIdr={paymentSummary.suggestedDpIdr}
        payments={paymentSummary.payments}
        isCustomer
        simulatedAllowed={dokuSimulationAllowed()}
      />

      {/* Milestones & Revision Quota */}
      <MilestoneTracker
        orderId={order.id}
        milestones={milestoneSummary.milestones}
        revisionsUsed={milestoneSummary.revisionsUsed}
        revisionLimit={milestoneSummary.revisionLimit}
        isCustomer
      />

      {/* Testimonial Prompt when Completed */}
      {order.status === "completed" && (
        <TestimonialForm
          orderId={order.id}
          defaultAuthorName={order.contactName}
          defaultCompanyName={order.companyName}
          existing={existingTestimonial}
        />
      )}

      {/* Project Overview & Requirements */}
      <section className="card space-y-5 p-5 sm:p-6">
        <h2 className="text-base font-semibold">Detail Kebutuhan Proyek</h2>
        <div className="space-y-4 text-xs">
          <div>
            <p className="font-semibold text-muted-foreground">Deskripsi Singkat</p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
              {order.shortDescription}
            </p>
          </div>

          {requirements && (
            <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
              {requirements.detailedRequirements && (
                <div className="sm:col-span-2">
                  <p className="font-semibold text-muted-foreground">Detail Kebutuhan</p>
                  <p className="mt-1 whitespace-pre-wrap leading-relaxed text-foreground">
                    {requirements.detailedRequirements}
                  </p>
                </div>
              )}
              {requirements.currentProblems && (
                <div>
                  <p className="font-semibold text-muted-foreground">Masalah Saat Ini</p>
                  <p className="mt-1 whitespace-pre-wrap text-foreground">
                    {requirements.currentProblems}
                  </p>
                </div>
              )}
              {requirements.targetUsers && (
                <div>
                  <p className="font-semibold text-muted-foreground">Target Pengguna</p>
                  <p className="mt-1 whitespace-pre-wrap text-foreground">
                    {requirements.targetUsers}
                  </p>
                </div>
              )}
              {requirements.currentTechStack && (
                <div>
                  <p className="font-semibold text-muted-foreground">Teknologi Saat Ini</p>
                  <p className="mt-1 text-foreground">{requirements.currentTechStack}</p>
                </div>
              )}
              {requirements.desiredTechStack && (
                <div>
                  <p className="font-semibold text-muted-foreground">Teknologi Diinginkan</p>
                  <p className="mt-1 text-foreground">{requirements.desiredTechStack}</p>
                </div>
              )}
              {requirements.platforms.length > 0 && (
                <div className="sm:col-span-2">
                  <p className="font-semibold text-muted-foreground">Platform</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {requirements.platforms.map((p) => (
                      <span key={p} className="tag-badge">
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {requirements.keyFeatures && (
                <div>
                  <p className="font-semibold text-muted-foreground">Fitur Utama</p>
                  <p className="mt-1 whitespace-pre-wrap text-foreground">
                    {requirements.keyFeatures}
                  </p>
                </div>
              )}
              {requirements.expectedOutput && (
                <div>
                  <p className="font-semibold text-muted-foreground">Output Diharapkan</p>
                  <p className="mt-1 whitespace-pre-wrap text-foreground">
                    {requirements.expectedOutput}
                  </p>
                </div>
              )}

              {(requirements.problemUrl ||
                requirements.errorMessage ||
                requirements.reproductionSteps ||
                requirements.operationalImpact) && (
                <div className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 sm:col-span-2">
                  <p className="font-semibold text-amber-300">Diagnostik Fix Project</p>
                  {requirements.problemUrl && (
                    <p>
                      <span className="text-muted-foreground">URL Bermasalah:</span>{" "}
                      <a
                        href={requirements.problemUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-accent hover:underline"
                      >
                        {requirements.problemUrl}
                      </a>
                    </p>
                  )}
                  {requirements.isProduction !== null && (
                    <p>
                      <span className="text-muted-foreground">Lingkungan:</span>{" "}
                      {requirements.isProduction ? "Production" : "Staging / Dev"}
                    </p>
                  )}
                  {requirements.operationalImpact && (
                    <p>
                      <span className="text-muted-foreground">Dampak Operasional:</span>{" "}
                      {requirements.operationalImpact}
                    </p>
                  )}
                  {requirements.errorMessage && (
                    <div>
                      <p className="text-muted-foreground">Pesan Error:</p>
                      <pre className="mt-1 overflow-x-auto rounded-lg bg-background p-2.5 font-mono text-[11px]">
                        {requirements.errorMessage}
                      </pre>
                    </div>
                  )}
                  {requirements.reproductionSteps && (
                    <div>
                      <p className="text-muted-foreground">Langkah Reproduksi:</p>
                      <p className="mt-1 whitespace-pre-wrap">{requirements.reproductionSteps}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Attachments & Reference Links */}
      <div className="grid gap-5 md:grid-cols-2">
        <section className="card space-y-3 p-5">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <FileText className="h-4 w-4 text-accent" />
            Lampiran File ({attachments.length})
          </h2>
          {attachments.length === 0 ? (
            <p className="text-xs text-muted-foreground">Tidak ada file yang dilampirkan.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {attachments.map((att) => (
                <li
                  key={att.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background/60 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{att.originalName}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatBytes(att.sizeBytes)} · {att.category}
                    </p>
                  </div>
                  <a
                    href={`${att.downloadUrl}&disposition=attachment`}
                    className="btn-secondary !px-2.5 !py-1 text-xs"
                  >
                    <Download className="h-3 w-3" />
                    Unduh
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card space-y-3 p-5">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Link2 className="h-4 w-4 text-accent" />
            Link Referensi ({links.length})
          </h2>
          {links.length === 0 ? (
            <p className="text-xs text-muted-foreground">Tidak ada link referensi.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {links.map((l) => (
                <li
                  key={l.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background/60 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">{l.label || l.linkType}</p>
                    <a
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex max-w-full items-center gap-1 truncate text-[11px] text-accent hover:underline"
                    >
                      <span className="truncate">{l.url}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Embedded Live Chat */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Diskusi Live Chat</h2>
          <Link
            href={`/dashboard/orders/${order.id}/chat`}
            className="text-xs text-accent hover:underline"
          >
            Mode Layar Penuh →
          </Link>
        </div>
        <LiveChat
          orderId={order.id}
          viewerRole="customer"
          viewerName={order.contactName}
          compactHeight
        />
      </section>

      {/* Activity Timeline & Status History */}
      <div className="grid gap-5 md:grid-cols-2">
        <section className="card space-y-4 p-5">
          <h2 className="text-base font-semibold">Activity Timeline</h2>
          <ActivityTimeline items={activityLogs} />
        </section>
        <section className="card space-y-4 p-5">
          <h2 className="text-base font-semibold">Riwayat Status</h2>
          <StatusHistoryList items={statusHistories} />
        </section>
      </div>
    </div>
  );
}
