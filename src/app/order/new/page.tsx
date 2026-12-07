import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { getUserProfile } from "@/lib/project-orders/service";
import { OrderWizard } from "@/components/project-orders/order-wizard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ajukan Proyek Baru — Order Wizard",
  description:
    "Lengkapi formulir pengajuan proyek, perbaikan aplikasi, penambahan fitur, atau konsultasi teknis dengan AktifKoding.",
  alternates: { canonical: "/order/new" },
};

export default async function NewOrderPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const category = typeof sp.category === "string" ? sp.category : undefined;
  const subcategory = typeof sp.subcategory === "string" ? sp.subcategory : undefined;
  const projectName = typeof sp.projectName === "string" ? sp.projectName : undefined;
  const shortDescription =
    typeof sp.shortDescription === "string" ? sp.shortDescription : undefined;
  const desiredTechStack = typeof sp.techStack === "string" ? sp.techStack : undefined;
  const budgetRaw = typeof sp.budget === "string" ? Number.parseInt(sp.budget, 10) : undefined;
  const budget = typeof budgetRaw === "number" && Number.isFinite(budgetRaw) ? budgetRaw : undefined;
  const deadline = typeof sp.deadline === "string" ? sp.deadline : undefined;
  const priority = typeof sp.priority === "string" ? sp.priority : undefined;
  const features = typeof sp.features === "string" ? sp.features : undefined;
  const platforms =
    typeof sp.platforms === "string"
      ? sp.platforms
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined;
  const stepRaw = typeof sp.step === "string" ? Number.parseInt(sp.step, 10) : undefined;

  const user = await getSessionUser();
  const profile = user ? await getUserProfile(user.id) : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/order"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Layanan Order
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            Formulir Pengajuan Proyek
          </h1>
        </div>
        <Link href="/dashboard" className="btn-secondary text-xs">
          Lihat Order Saya
        </Link>
      </div>

      <OrderWizard
        initialCategory={category}
        initialSubcategory={subcategory}
        initialProjectName={projectName}
        initialShortDescription={shortDescription}
        initialDesiredTechStack={desiredTechStack}
        initialBudget={budget}
        initialDeadline={deadline}
        initialPriority={priority}
        initialFeatures={features}
        initialPlatforms={platforms}
        initialStep={stepRaw}
        signedInUser={
          user
            ? {
                email: user.email,
                fullName: profile?.fullName ?? "",
                whatsapp: profile?.whatsapp ?? "",
                companyName: profile?.companyName ?? "",
                preferredContact: profile?.preferredContact ?? "chat",
              }
            : null
        }
      />
    </div>
  );
}
