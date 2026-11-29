import { useState } from "react";
import { Home } from "lucide-react";
import { Input } from "@/components/ui/input";
import { calculateMortgage, defaultMortgage, formatRupiah } from "@/lib/simulation";
import { cn } from "@/lib/utils";

const downPaymentOptions = [0.05, 0.1, 0.2, 0.3] as const;
const tenorOptions = [10, 15, 20, 25] as const;

/**
 * Simulasi KPR untuk pembeli akhir rumah hasil flipping: menunjukkan cicilan per bulan dan
 * penghasilan minimal (cicilan ≤ 30% penghasilan). Bunga adalah asumsi yang bisa diubah,
 * bukan suku bunga resmi bank.
 */
export function KprSimulator({
  price,
  title = "Simulasi KPR pembeli",
}: {
  price: number;
  title?: string;
}) {
  const [downPaymentRate, setDownPaymentRate] = useState(defaultMortgage.downPaymentRate);
  const [years, setYears] = useState(defaultMortgage.years);
  const [rate, setRate] = useState(defaultMortgage.annualRatePercent);
  if (price <= 0) return null;
  const assumptions = { downPaymentRate, years, annualRatePercent: rate };
  const result = calculateMortgage(price, assumptions);
  return (
    <div className="rounded-lg border border-border bg-card p-5" aria-labelledby="kpr-title">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-deep">
          <Home className="size-4" aria-hidden="true" />
        </span>
        <div>
          <h3 id="kpr-title" className="text-sm font-semibold">
            {title}
          </h3>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Rumah hasil renovasi dijual kepada pembeli dengan KPR BTN. Perkiraan cicilan untuk harga
            jual {formatRupiah(price)}.
          </p>
        </div>
      </div>
      <div className="mt-4 grid gap-5 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-4">
          <Choice
            label="Uang muka"
            options={downPaymentOptions.map((value) => ({ value, text: `${value * 100}%` }))}
            value={downPaymentRate}
            onChange={setDownPaymentRate}
          />
          <Choice
            label="Tenor"
            options={tenorOptions.map((value) => ({ value, text: `${value} th` }))}
            value={years}
            onChange={setYears}
          />
          <label className="block text-[11px] text-muted-foreground">
            Bunga per tahun (asumsi)
            <div className="relative mt-1 w-32">
              <Input
                type="number"
                inputMode="decimal"
                min={0}
                max={30}
                step={0.25}
                value={rate}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  if (Number.isFinite(next)) setRate(Math.min(30, Math.max(0, next)));
                }}
                className="h-9 pr-8"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                %
              </span>
            </div>
          </label>
        </div>
        <dl className="space-y-2 text-xs">
          <Row label="Uang muka">{formatRupiah(result.downPayment)}</Row>
          <Row label="Pokok pinjaman">{formatRupiah(result.principal)}</Row>
          <div className="rounded-md bg-brand-soft px-3 py-2">
            <dt className="text-[11px] text-brand-deep">Cicilan per bulan</dt>
            <dd className="text-lg font-semibold text-brand-deep">
              {formatRupiah(result.monthlyPayment)}
            </dd>
          </div>
          <Row label="Penghasilan minimal pembeli">{formatRupiah(result.minimumIncome)}/bln</Row>
        </dl>
      </div>
      <p className="mt-4 text-[11px] leading-5 text-muted-foreground">
        Anuitas dengan bunga tetap selama tenor; penghasilan minimal memakai batas cicilan 30%. Suku
        bunga dan syarat KPR mengikuti ketentuan BTN saat pengajuan.
      </p>
    </div>
  );
}

function Choice<T extends number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; text: string }[];
  value: number;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1 text-[11px] text-muted-foreground">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            className={cn(
              "h-8 rounded-full border px-3 text-xs font-medium transition-colors",
              option.value === value
                ? "border-brand bg-brand text-white"
                : "border-border bg-background hover:border-brand",
            )}
          >
            {option.text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border pb-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}
