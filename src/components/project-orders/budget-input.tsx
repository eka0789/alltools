"use client";

import { useState } from "react";
import { Info, Wallet } from "lucide-react";
import { BUDGET_PRESETS, DEFAULT_BUDGET_IDR } from "@/lib/project-orders/constants";
import { formatRupiah, parseRupiahInput } from "@/lib/project-orders/validation";

interface BudgetInputProps {
  value: number | null;
  isFlexible: boolean;
  onChange: (value: number | null, isFlexible: boolean) => void;
  error?: string;
}

export function BudgetInput({ value, isFlexible, onChange, error }: BudgetInputProps) {
  const [cleared, setCleared] = useState(false);
  const displayValue =
    cleared && (value === 0 || value === null)
      ? ""
      : (value ?? DEFAULT_BUDGET_IDR).toLocaleString("id-ID");

  function handleInputChange(nextRaw: string) {
    if (nextRaw.trim() === "") {
      setCleared(true);
      onChange(0, false);
      return;
    }
    const parsed = parseRupiahInput(nextRaw);
    if (parsed === null) return;
    setCleared(false);
    onChange(parsed, false);
  }

  function selectPreset(amount: number) {
    setCleared(false);
    onChange(amount, false);
  }

  function toggleFlexible(nextFlex: boolean) {
    setCleared(false);
    if (nextFlex) {
      onChange(null, true);
    } else {
      onChange(value ?? DEFAULT_BUDGET_IDR, false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="budget-idr-input" className="flex items-center gap-2 text-sm font-semibold">
          <Wallet className="h-4 w-4 text-accent" />
          Estimasi Budget Anda
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium transition-colors hover:border-accent/60">
          <input
            type="checkbox"
            checked={isFlexible}
            onChange={(e) => toggleFlexible(e.target.checked)}
            className="h-3.5 w-3.5 rounded accent-[var(--accent)]"
          />
          <span>Budget fleksibel / belum ditentukan</span>
        </label>
      </div>

      {!isFlexible ? (
        <div className="space-y-3">
          <div className="relative flex items-center">
            <span className="pointer-events-none absolute left-3.5 font-mono text-sm font-semibold text-accent">
              Rp
            </span>
            <input
              id="budget-idr-input"
              type="text"
              inputMode="numeric"
              aria-label="Nominal budget dalam Rupiah"
              value={displayValue}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder="50.000"
              className="input h-12 !pl-11 !pr-24 font-mono text-lg font-semibold tracking-tight"
            />
            <span className="pointer-events-none absolute right-3.5 rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              IDR
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Contoh nominal:</span>
            {BUDGET_PRESETS.map((preset) => {
              const active = !isFlexible && value === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => selectPreset(preset)}
                  className={`rounded-full border px-3 py-1 font-mono text-xs transition-all ${
                    active
                      ? "border-accent bg-accent-soft font-semibold text-accent"
                      : "border-border bg-card text-muted-foreground hover:border-accent/60 hover:text-foreground"
                  }`}
                >
                  {formatRupiah(preset)}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-accent/30 bg-accent-soft/40 p-4 text-sm">
          <p className="font-medium text-foreground">Mode Budget Fleksibel Aktif</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Anda dapat mendiskusikan kebutuhan terlebih dahulu, lalu tim AktifKoding akan
            memberikan estimasi biaya dan rincian scope yang transparan.
          </p>
        </div>
      )}

      {error && <p className="text-xs font-medium text-rose-400">{error}</p>}

      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-muted/50 p-3.5 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        <p>
          Masukkan budget yang kamu siapkan untuk kebutuhan ini. Kami akan mempelajari scope
          proyek dan memberikan estimasi serta rekomendasi solusi yang sesuai. Nominal ini
          bukan harga final otomatis sebelum penawaran resmi disetujui bersama.
        </p>
      </div>
    </div>
  );
}
