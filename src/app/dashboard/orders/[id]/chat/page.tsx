import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { resolveOrderAccess } from "@/lib/project-orders/access";
import { getProjectOrderDetail } from "@/lib/project-orders/service";
import { LiveChat } from "@/components/project-orders/live-chat";

export const dynamic = "force-dynamic";

export default async function ClientOrderChatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/dashboard/orders/${id}/chat`)}`);
  }

  const access = await resolveOrderAccess(id, { user, admin: null });
  if (!access) notFound();

  const detail = await getProjectOrderDetail(id, access.viewer);
  if (!detail) notFound();

  const { order, assignments } = detail;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href={`/dashboard/orders/${order.id}`}
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Detail Order #{order.orderNumber}
          </Link>
          <h1 className="mt-1 text-xl font-bold tracking-tight">
            Live Chat · {order.projectName}
          </h1>
        </div>
      </div>

      <LiveChat
        orderId={order.id}
        viewerRole="customer"
        viewerName={order.contactName}
        projectInfo={{
          orderId: order.id,
          orderNumber: order.orderNumber,
          projectName: order.projectName,
          serviceCategory: order.serviceCategory,
          serviceSubcategory: order.serviceSubcategory,
          initialBudgetIdr: order.initialBudgetIdr,
          isBudgetFlexible: order.isBudgetFlexible,
          approvedBudgetIdr: order.approvedBudgetIdr,
          deadlinePreset: order.deadlinePreset,
          deadlineDate: order.deadlineDate,
          confirmedDeadlineDate: order.confirmedDeadlineDate,
          status: order.status,
          assignedDevelopers: assignments.map((a) => a.developerName),
          detailHref: `/dashboard/orders/${order.id}`,
        }}
      />
    </div>
  );
}
