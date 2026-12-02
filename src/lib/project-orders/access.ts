import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { ensureProjectOrderSchema } from "@/db/ensure-project-order-schema";
import { developerAssignments, projectOrders, type ProjectOrder } from "@/db/schema";
import { getAdminIdentity, roleCan, type AdminIdentity, type AdminRole } from "@/lib/admin";
import { getSessionUser, type SessionUser } from "@/lib/auth";

export type OrderViewer =
  | {
      role: "customer";
      userId: number;
      name: string;
      email: string;
    }
  | {
      role: "admin" | "developer";
      staffName: string;
      adminRole: AdminRole;
    };

export interface OrderAccessResult {
  viewer: OrderViewer;
  order: ProjectOrder;
  canManage: boolean; // assign devs, create quotations, internal notes
  canUpdateStatus: boolean; // update status, deadline, chat
  canSeeInternal: boolean; // view internalNotes & internal activity logs
}

export function isCustomerOwner(order: Pick<ProjectOrder, "userId" | "deletedAt">, userId: number): boolean {
  return order.deletedAt === null && order.userId === userId;
}

export function isDeveloperAssigned(
  assignments: { developerName: string; active: boolean }[],
  staffName: string,
): boolean {
  const needle = staffName.trim().toLowerCase();
  return assignments.some(
    (a) => a.active && a.developerName.trim().toLowerCase() === needle,
  );
}

export async function resolveOrderAccess(
  orderId: string,
  opts?: {
    user?: SessionUser | null;
    admin?: AdminIdentity | null;
    preferStaff?: boolean;
  },
): Promise<OrderAccessResult | null> {
  await ensureProjectOrderSchema();

  const [orderRows, activeAssignments] = await Promise.all([
    db
      .select()
      .from(projectOrders)
      .where(and(eq(projectOrders.id, orderId), isNull(projectOrders.deletedAt)))
      .limit(1),
    db
      .select()
      .from(developerAssignments)
      .where(and(eq(developerAssignments.orderId, orderId), eq(developerAssignments.active, true))),
  ]);

  const order = orderRows[0];
  if (!order) return null;

  const admin = opts?.admin !== undefined ? opts.admin : await getAdminIdentity();
  const user = opts?.user !== undefined ? opts.user : await getSessionUser();

  const tryStaff = (): OrderAccessResult | null => {
    if (!admin || !roleCan(admin.role, "projects")) return null;
    if (roleCan(admin.role, "projects_manage")) {
      return {
        viewer: {
          role: "admin",
          staffName: admin.name,
          adminRole: admin.role,
        },
        order,
        canManage: true,
        canUpdateStatus: true,
        canSeeInternal: true,
      };
    }
    if (admin.role === "developer" && isDeveloperAssigned(activeAssignments, admin.name)) {
      return {
        viewer: {
          role: "developer",
          staffName: admin.name,
          adminRole: admin.role,
        },
        order,
        canManage: false,
        canUpdateStatus: true,
        canSeeInternal: true,
      };
    }
    return null;
  };

  const tryCustomer = (): OrderAccessResult | null => {
    if (!user) return null;
    if (!isCustomerOwner(order, user.id)) return null;
    return {
      viewer: {
        role: "customer",
        userId: user.id,
        name: order.contactName || user.email.split("@")[0],
        email: user.email,
      },
      order,
      canManage: false,
      canUpdateStatus: false,
      canSeeInternal: false,
    };
  };

  if (opts?.preferStaff) {
    return tryStaff() ?? tryCustomer();
  }
  return tryCustomer() ?? tryStaff();
}
