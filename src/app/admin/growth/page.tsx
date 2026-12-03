import { redirect } from "next/navigation";
import { getAdminIdentity, roleCan } from "@/lib/admin";
import { listAffiliatesAdmin } from "@/lib/affiliates";
import { listSponsorsAdmin } from "@/lib/sponsors";
import { listAllTestimonialsAdmin } from "@/lib/testimonials";
import { AdminGrowthClient } from "./client";

export const dynamic = "force-dynamic";

export default async function AdminGrowthPage() {
  const identity = await getAdminIdentity();
  if (!identity) redirect("/admin");
  if (!roleCan(identity.role, "billing")) redirect("/admin?error=forbidden");

  const [testimonials, sponsors, aff] = await Promise.all([
    listAllTestimonialsAdmin(),
    listSponsorsAdmin(),
    listAffiliatesAdmin(),
  ]);

  return (
    <div className="space-y-6 py-2">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Growth, Sponsors &amp; Testimoni</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Moderasi testimoni proyek klien, aktifkan slot sponsored listing, dan kelola payout
          komisi affiliate.
        </p>
      </div>
      <AdminGrowthClient
        initialTestimonials={testimonials}
        initialSponsors={sponsors}
        initialAffiliates={aff.affiliates}
        initialConversions={aff.conversions}
      />
    </div>
  );
}
