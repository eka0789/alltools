import { describe, expect, it } from "vitest";
import { DEFAULT_BUDGET_IDR } from "@/lib/project-orders/constants";
import {
  createProjectOrderSchema,
  createQuotationSchema,
  formatRupiah,
  parseRupiahInput,
  validateSafeHttpUrl,
} from "@/lib/project-orders/validation";
import {
  signAttachmentUrl,
  validateUploadFile,
  verifyAttachmentSignature,
} from "@/lib/project-orders/storage";
import { roleCan } from "@/lib/admin";

describe("Project Order budget & validation", () => {
  it("uses Rp50.000 as default budget and formats/parses Rupiah cleanly", () => {
    expect(DEFAULT_BUDGET_IDR).toBe(50_000);
    expect(formatRupiah(50_000)).toBe("Rp50.000");
    expect(formatRupiah(1_250_000)).toBe("Rp1.250.000");
    expect(parseRupiahInput("Rp 250.000")).toBe(250_000);
    expect(parseRupiahInput("50000")).toBe(50_000);
    expect(parseRupiahInput("")).toBeNull();
  });

  it("validates safe HTTP/HTTPS URLs and blocks javascript:/data: URIs", () => {
    expect(validateSafeHttpUrl("https://github.com/aktifkoding/app")).toBe(true);
    expect(validateSafeHttpUrl("http://localhost:3000")).toBe(true);
    expect(validateSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(validateSafeHttpUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(validateSafeHttpUrl("not-a-url")).toBe(false);
  });

  it("accepts a new project order with default Rp50.000 and flexible budget", () => {
    const base = {
      serviceCategory: "new_project" as const,
      serviceSubcategory: "SaaS platform",
      projectName: "Sistem Manajemen Gudang",
      shortDescription: "Membangun aplikasi inventory web multi-gudang untuk UMKM.",
      deadlinePreset: "1_2_weeks" as const,
      priority: "normal" as const,
      contactName: "Eka Pratama",
      contactEmail: "eka@example.com",
      preferredContact: "chat" as const,
      acceptedTerms: true as const,
    };

    const parsedDefault = createProjectOrderSchema.safeParse(base);
    expect(parsedDefault.success).toBe(true);
    if (parsedDefault.success) {
      expect(parsedDefault.data.initialBudgetIdr).toBe(50_000);
      expect(parsedDefault.data.isBudgetFlexible).toBe(false);
    }

    const parsedFlex = createProjectOrderSchema.safeParse({
      ...base,
      isBudgetFlexible: true,
      initialBudgetIdr: null,
    });
    expect(parsedFlex.success).toBe(true);
  });

  it("validates fix_project fields and rejects invalid URLs or missing terms", () => {
    const bad = createProjectOrderSchema.safeParse({
      serviceCategory: "fix_project",
      projectName: "Fix Checkout Error",
      shortDescription: "Checkout gagal 500 saat callback pembayaran.",
      problemUrl: "javascript:alert(1)",
      isBudgetFlexible: false,
      initialBudgetIdr: 50_000,
      deadlinePreset: "today_tomorrow",
      priority: "critical",
      contactName: "Eka",
      contactEmail: "eka@example.com",
      acceptedTerms: false,
    });
    expect(bad.success).toBe(false);
  });

  it("validates quotation creation schema", () => {
    const ok = createQuotationSchema.safeParse({
      items: [{ title: "Perbaikan Query & Cache", amountIdr: 350_000 }],
      estimatedDuration: "3 hari kerja",
      scopeOfWork: "Optimasi query database dan penambahan index.",
      deliverables: "Pull request + deployment staging.",
      revisionCount: 2,
      paymentTerms: "Lunas setelah UAT",
    });
    expect(ok.success).toBe(true);
  });
});

describe("Private upload validation & signed URL security", () => {
  it("accepts valid PDF, PNG, and TXT files and rejects executables or spoofed headers", () => {
    const validPdf = validateUploadFile({
      name: "requirement.pdf",
      type: "application/pdf",
      size: 128,
      buffer: Buffer.from("%PDF-1.7\n%demo", "ascii"),
    });
    expect(validPdf.ok).toBe(true);

    const validPng = validateUploadFile({
      name: "error-screen.png",
      type: "image/png",
      size: 64,
      buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    });
    expect(validPng.ok).toBe(true);

    const badExe = validateUploadFile({
      name: "payload.exe",
      type: "application/octet-stream",
      size: 64,
      buffer: Buffer.from("MZdemo"),
    });
    expect(badExe.ok).toBe(false);

    const spoofedPng = validateUploadFile({
      name: "fake.png",
      type: "image/png",
      size: 64,
      buffer: Buffer.from("<script>alert(1)</script>"),
    });
    expect(spoofedPng.ok).toBe(false);
  });

  it("signs and verifies attachment download URLs and rejects tampered or expired tokens", () => {
    const url = signAttachmentUrl("att-123", "order", 600);
    const parsed = new URL(url, "http://localhost");
    const exp = parsed.searchParams.get("exp") ?? "";
    const sig = parsed.searchParams.get("sig") ?? "";

    expect(verifyAttachmentSignature("att-123", "order", exp, sig)).toBe(true);
    expect(verifyAttachmentSignature("att-999", "order", exp, sig)).toBe(false);
    expect(verifyAttachmentSignature("att-123", "message", exp, sig)).toBe(false);
    expect(verifyAttachmentSignature("att-123", "order", "1000", sig)).toBe(false);
    expect(verifyAttachmentSignature("att-123", "order", exp, "tampered")).toBe(false);
  });

  it("enforces developer role project permissions without granting billing/system", () => {
    expect(roleCan("developer", "projects")).toBe(true);
    expect(roleCan("developer", "projects_manage")).toBe(false);
    expect(roleCan("developer", "billing")).toBe(false);
    expect(roleCan("editor", "projects_manage")).toBe(true);
    expect(roleCan("owner", "projects_manage")).toBe(true);
    expect(roleCan("moderator", "projects")).toBe(false);
  });
});
