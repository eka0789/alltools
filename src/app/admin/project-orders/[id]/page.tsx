import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  FileText,
  Link2,
  Mail,
  Phone,
} from "lucide-react";
import { getAdminIdentity, listConfiguredStaff, roleCan } from "@/lib/admin";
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
import {
  ActivityTimeline,
  StatusHistoryList,
} from "@/components/project-orders/activity-timeline";
import { AdminOrderWorkspace } from "@/components/project-orders/admin-order-workspace";
import { MilestoneTracker } from "@/components/project-orders/milestone-tracker";
import { PaymentPanel } from "@/components/project-orders/payment-panel";
import { QuotationPanel } from "@/components/project-orders/quotation-panel";
import {
  OrderProgressIndicator,
  OrderStatusBadge,
  PaymentStatusBadge,
  PriorityBadge,
  ServiceCategoryBadge,
} from "@/components/project-orders/status-badge";

export const dynamic = "force-dynamic";

export default async function AdminProjectOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const identity = await getAdminIdentity();
  if (!identity) redirect("/admin");
  if (!roleCan(identity.role, "projects")) redirect("/admin?error=forbidden");

  const { id } = await params;
  const access = await resolveOrderAccess(id, {
    admin: identity,
    user: null,
    preferStaff: true,
  });
  if (!access) notFound();

  const detail = await getProjectOrderDetail(id, access.viewer);
  if (!detail) notFound();

  const {
    order,
    requirements,
    attachments,
    links,
    quotations,
    assignments,
    statusHistories,
    activityLogs,
  } = detail;

  const staffOptions = listConfiguredStaff();
  const categoryDef = getServiceCategory(order.serviceCategory);
  const approvedQuotation = quotations.find((q) => q.status === "approved") ?? null;
  const targetBudget = order.approvedBudgetIdr ?? approvedQuotation?.totalAmountIdr ?? null;
  const [paymentSummary, milestoneSummary] = await Promise.all([
    getProjectOrderPaymentSummary(order.id, targetBudget),
    getMilestoneSummary(order.id),
  ]);

  return (
    <div className="space-y-6 py-2">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/admin/project-orders"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Daftar Project Orders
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

        <div className="card space-y-1 p-3.5 text-xs">
          <p className="font-semibold text-foreground">{order.contactName}</p>
          <p className="flex items-center gap-1.5 text-muted-foreground">
            <Mail className="h-3 w-3" />
            {order.contactEmail}
          </p>
          {order.contactWhatsapp && (
            <p className="flex items-center gap-1.5 text-muted-foreground">
              <Phone className="h-3 w-3" />
              {order.contactWhatsapp}
            </p>
          )}
          {order.companyName && (
            <p className="text-muted-foreground">Perusahaan: {order.companyName}</p>
          )}
          <p className="text-[11px] text-accent">
            Preferensi kontak: {order.preferredContact}
          </p>
        </div>
      </div>

      {/* Progress & Key Metadata */}
      <section className="card p-5">
        <OrderProgressIndicator status={order.status} />
        <div className="mt-4 grid gap-3 border-t border-border pt-4 text-xs sm:grid-cols-3">
          <div>
            <span className="text-muted-foreground">Layanan:</span>{" "}
            <strong className="text-foreground">
              {categoryDef?.label ?? order.serviceCategory}
            </strong>
          </div>
          <div>
            <span className="text-muted-foreground">Budget Awal Klien:</span>{" "}
            <strong className="font-mono text-foreground">
              {order.isBudgetFlexible || order.initialBudgetIdr === null
                ? "Fleksibel"
                : formatRupiah(order.initialBudgetIdr)}
            </strong>
          </div>
          <div>
            <span className="text-muted-foreground">Deadline Klien:</span>{" "}
            <strong className="text-foreground">
              {order.deadlineDate
                ? new Date(order.deadlineDate).toLocaleDateString("id-ID")
                : getDeadlinePresetLabel(order.deadlinePreset)}
            </strong>
          </div>
        </div>
      </section>

      {/* Project Requirements */}
      <section className="card space-y-4 p-5 text-xs">
        <h2 className="text-base font-semibold">Brief & Kebutuhan Teknis</h2>
        <p className="whitespace-pre-wrap text-sm text-foreground">{order.shortDescription}</p>
        {requirements && (
          <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
            {requirements.detailedRequirements && (
              <div className="sm:col-span-2">
                <p className="font-semibold text-muted-foreground">Detail Kebutuhan</p>
                <p className="mt-1 whitespace-pre-wrap text-foreground">
                  {requirements.detailedRequirements}
                </p>
              </div>
            )}
            {requirements.currentProblems && (
              <div>
                <p className="font-semibold text-muted-foreground">Masalah Dihadapi</p>
                <p className="mt-1 whitespace-pre-wrap">{requirements.currentProblems}</p>
              </div>
            )}
            {requirements.targetUsers && (
              <div>
                <p className="font-semibold text-muted-foreground">Target Pengguna</p>
                <p className="mt-1 whitespace-pre-wrap">{requirements.targetUsers}</p>
              </div>
            )}
            {requirements.currentTechStack && (
              <div>
                <p className="font-semibold text-muted-foreground">Tech Stack Saat Ini</p>
                <p className="mt-1">{requirements.currentTechStack}</p>
              </div>
            )}
            {requirements.desiredTechStack && (
              <div>
                <p className="font-semibold text-muted-foreground">Tech Stack Diinginkan</p>
                <p className="mt-1">{requirements.desiredTechStack}</p>
              </div>
            )}
            {requirements.platforms.length > 0 && (
              <div>
                <p className="font-semibold text-muted-foreground">Target Platform</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {requirements.platforms.map((platform) => (
                    <span key={platform} className="tag-badge">
                      {platform}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {requirements.keyFeatures && (
              <div>
                <p className="font-semibold text-muted-foreground">Fitur Utama</p>
                <p className="mt-1 whitespace-pre-wrap">{requirements.keyFeatures}</p>
              </div>
            )}
            {requirements.expectedOutput && (
              <div>
                <p className="font-semibold text-muted-foreground">Output Diharapkan</p>
                <p className="mt-1 whitespace-pre-wrap">{requirements.expectedOutput}</p>
              </div>
            )}
            {(requirements.problemUrl ||
              requirements.errorMessage ||
              requirements.reproductionSteps ||
              requirements.operationalImpact) && (
              <div className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 sm:col-span-2">
                <p className="font-semibold text-amber-300">Diagnostik Fix Project</p>
                {requirements.problemUrl && (
                  <p>URL: {requirements.problemUrl}</p>
                )}
                {requirements.isProduction !== null && (
                  <p>
                    Production: {requirements.isProduction ? "Ya (Production)" : "Tidak (Staging)"}
                  </p>
                )}
                {requirements.operationalImpact && (
                  <p>Dampak: {requirements.operationalImpact}</p>
                )}
                {requirements.errorMessage && (
                  <pre className="overflow-x-auto rounded bg-background p-2 font-mono text-[11px]">
                    {requirements.errorMessage}
                  </pre>
                )}
                {requirements.reproductionSteps && (
                  <p className="whitespace-pre-wrap">
                    Reproduksi: {requirements.reproductionSteps}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Attachments & Links */}
      <div className="grid gap-5 md:grid-cols-2">
        <section className="card space-y-3 p-5 text-xs">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <FileText className="h-4 w-4 text-accent" />
            Lampiran Privat ({attachments.length})
          </h2>
          {attachments.length === 0 ? (
            <p className="text-muted-foreground">Tidak ada lampiran.</p>
          ) : (
            <ul className="space-y-2">
              {attachments.map((att) => (
                <li
                  key={att.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{att.originalName}</p>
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

        <section className="card space-y-3 p-5 text-xs">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Link2 className="h-4 w-4 text-accent" />
            Link Referensi ({links.length})
          </h2>
          {links.length === 0 ? (
            <p className="text-muted-foreground">Tidak ada link referensi.</p>
          ) : (
            <ul className="space-y-2">
              {links.map((l) => (
                <li
                  key={l.id}
                  className="rounded-lg border border-border px-3 py-2"
                >
                  <p className="font-medium">{l.label || l.linkType}</p>
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex max-w-full items-center gap-1 truncate text-accent hover:underline"
                  >
                    <span className="truncate">{l.url}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Existing Quotations */}
      <QuotationPanel
        orderId={order.id}
        initialBudgetIdr={order.initialBudgetIdr}
        isBudgetFlexible={order.isBudgetFlexible}
        quotations={quotations}
        isCustomer={false}
      />

      {/* Payments Summary */}
      <PaymentPanel
        orderId={order.id}
        approvedBudgetIdr={paymentSummary.approvedBudgetIdr}
        totalPaidIdr={paymentSummary.totalPaidIdr}
        remainingIdr={paymentSummary.remainingIdr}
        suggestedDpIdr={paymentSummary.suggestedDpIdr}
        payments={paymentSummary.payments}
        isCustomer={false}
      />

      {/* Milestones & Revision Quota */}
      <MilestoneTracker
        orderId={order.id}
        milestones={milestoneSummary.milestones}
        revisionsUsed={milestoneSummary.revisionsUsed}
        revisionLimit={milestoneSummary.revisionLimit}
        isCustomer={false}
        canManage={access.canManage}
      />

      {/* Interactive Admin/Developer Workspace (Chat, Status, Assign, Notes, Quotation Builder) */}
      <AdminOrderWorkspace
        orderId={order.id}
        currentStatus={order.status}
        confirmedDeadlineDate={order.confirmedDeadlineDate}
        initialInternalNotes={order.internalNotes ?? ""}
        activeAssignments={assignments}
        staffOptions={staffOptions}
        canManage={access.canManage}
        canUpdateStatus={access.canUpdateStatus}
        viewerName={identity.name}
      />

      {/* Timelines */}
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
