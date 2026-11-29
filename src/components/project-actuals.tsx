import { useState } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { DateInput } from "@/components/date-input";
import {
  FormattedNumberInput,
  formatIndonesianNumber,
  parseIndonesianNumber,
} from "@/components/formatted-number-input";
import { Input } from "@/components/ui/input";
import { compareActualResult, daysOnMarket, summarizeRabActuals } from "@/lib/actuals";
import {
  buyerFinancingOptions,
  emptySaleActual,
  type FlippingProject,
  type RabItem,
  type SaleActual,
} from "@/lib/flipping";
import { formatRupiah } from "@/lib/simulation";
import { cn } from "@/lib/utils";

type Props = { project: FlippingProject; onChange: (project: FlippingProject) => void };

const signed = (value: number) =>
  `${value > 0 ? "+" : value < 0 ? "−" : ""}${formatRupiah(Math.abs(value))}`;

/** Biaya aktual renovasi per item RAB, dibandingkan dengan rencana. */
export function RenovationActuals({ project, onChange }: Props) {
  const summary = summarizeRabActuals(project.rab);
  const setActual = (id: string, actual: number | undefined) =>
    onChange({
      ...project,
      rab: project.rab.map((item) => {
        if (item.id !== id) return item;
        if (actual !== undefined) return { ...item, actual };
        const { actual: _removed, ...rest } = item;
        return rest;
      }),
    });
  return (
    <section aria-labelledby="actual-cost-title" className="space-y-5">
      <div>
        <h2 id="actual-cost-title" className="text-lg font-semibold">
          Biaya aktual renovasi
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Catat biaya yang benar-benar keluar untuk tiap pekerjaan RAB. Selisih dihitung hanya dari
          pekerjaan yang sudah dicatat, sehingga bisa dipantau selama renovasi berjalan.
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="RAB rencana" value={formatRupiah(summary.planned)} />
        <Stat
          label={`Aktual tercatat (${summary.recorded}/${summary.items} pekerjaan)`}
          value={formatRupiah(summary.actual)}
        />
        <Stat
          label="Selisih pekerjaan tercatat"
          value={signed(summary.variance)}
          tone={summary.variance > 0 ? "bad" : summary.variance < 0 ? "good" : undefined}
        />
        <Stat label="Proyeksi biaya akhir" value={formatRupiah(summary.projected)} strong />
      </dl>
      {summary.items === 0 ? (
        <p className="text-sm text-muted-foreground">
          Isi RAB renovasi di tahap Analisis terlebih dahulu.
        </p>
      ) : (
        <div className="space-y-6">
          {summary.groups.map((group) => (
            <div key={group.group}>
              <div className="flex items-baseline justify-between gap-3 border-b border-border pb-2">
                <h3 className="text-sm font-semibold">{group.group}</h3>
                <span className="text-xs text-muted-foreground">
                  {formatRupiah(group.actual)} dari {formatRupiah(group.planned)} · {group.recorded}
                  /{group.items}
                </span>
              </div>
              <ul className="divide-y divide-border">
                {project.rab
                  .filter(
                    (item) =>
                      item.group === group.group &&
                      (item.volume * item.price > 0 || item.actual !== undefined),
                  )
                  .map((item) => (
                    <ActualRow
                      key={item.id}
                      item={item}
                      onChange={(value) => setActual(item.id, value)}
                    />
                  ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function ActualRow({
  item,
  onChange,
}: {
  item: RabItem;
  onChange: (value: number | undefined) => void;
}) {
  const plan = item.volume * item.price;
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (item.actual === undefined ? "" : formatIndonesianNumber(item.actual));
  const diff = item.actual === undefined ? null : item.actual - plan;
  return (
    <li className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_10rem_11rem] sm:items-center sm:gap-4">
      <div className="flex min-w-0 items-start gap-2">
        {item.actual === undefined ? (
          <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
        )}
        <div className="min-w-0">
          <p className="text-sm font-medium">{item.name || "Pekerjaan tanpa nama"}</p>
          <p className="text-xs text-muted-foreground">
            Rencana {formatRupiah(plan)} · {formatIndonesianNumber(item.volume)} {item.unit}
          </p>
        </div>
      </div>
      <label className="block text-[11px] text-muted-foreground">
        <span className="sr-only">Biaya aktual {item.name}</span>
        <div className="relative mt-1 sm:mt-0">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
            Rp
          </span>
          <Input
            type="text"
            inputMode="decimal"
            aria-label={`Biaya aktual ${item.name}`}
            placeholder="Belum dicatat"
            className="h-9 pl-9 text-right text-sm text-foreground"
            value={shown}
            onFocus={() => setDraft(item.actual === undefined ? "" : String(item.actual))}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => {
              const raw = (draft ?? "").trim();
              setDraft(null);
              if (!raw) return onChange(undefined);
              const value = parseIndonesianNumber(raw);
              if (value !== null && value >= 0) onChange(Math.round(value));
            }}
          />
        </div>
      </label>
      <p
        className={cn(
          "text-xs sm:text-right",
          diff === null && "hidden sm:block",
          diff === null ? "text-muted-foreground" : diff > 0 ? "text-destructive" : "text-success",
        )}
      >
        {diff === null ? "–" : diff === 0 ? "Sesuai rencana" : `${signed(diff)} dari rencana`}
      </p>
    </li>
  );
}

/** Hasil penjualan nyata dan perbandingan laba aktual dengan estimasi. */
export function SaleActuals({ project, onChange }: Props) {
  const sale = project.saleActual ?? emptySaleActual;
  const set = (patch: Partial<SaleActual>) =>
    onChange({ ...project, saleActual: { ...sale, ...patch } });
  const comparison = compareActualResult(project);
  const days = daysOnMarket(sale.listedDate, sale.soldDate);
  return (
    <section aria-labelledby="sale-actual-title" className="space-y-5">
      <div>
        <h2 id="sale-actual-title" className="text-lg font-semibold">
          Hasil penjualan
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Catat harga tayang dan harga terjual untuk membandingkan laba aktual dengan estimasi di
          tahap Analisis.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <MoneyField
          label="Harga tayang (dipasarkan)"
          value={sale.listPrice}
          onChange={(listPrice) => set({ listPrice })}
        />
        <label className="block text-xs">
          Tanggal mulai dipasarkan
          <DateInput
            className="mt-2"
            value={sale.listedDate}
            onChange={(listedDate) => set({ listedDate })}
          />
        </label>
        <MoneyField
          label="Harga terjual (transaksi)"
          value={sale.soldPrice}
          onChange={(soldPrice) => set({ soldPrice })}
        />
        <label className="block text-xs">
          Tanggal terjual
          <DateInput
            className="mt-2"
            value={sale.soldDate}
            {...(sale.listedDate ? { min: sale.listedDate } : {})}
            onChange={(soldDate) => set({ soldDate })}
          />
        </label>
      </div>
      <fieldset>
        <legend className="mb-2 text-xs">Cara bayar pembeli</legend>
        <div className="flex flex-wrap gap-1.5">
          {buyerFinancingOptions.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={sale.financing === option}
              onClick={() => set({ financing: sale.financing === option ? "" : option })}
              className={cn(
                "h-8 rounded-full border px-3 text-xs font-medium transition-colors",
                sale.financing === option
                  ? "border-brand bg-brand text-white"
                  : "border-border bg-background hover:border-brand",
              )}
            >
              {option}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="rounded-lg border border-border bg-card p-5">
        <h3 className="text-sm font-semibold">Estimasi vs aktual</h3>
        {comparison.actual === null ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Isi harga terjual untuk melihat laba aktual. Estimasi laba saat ini{" "}
            <span className="font-medium text-foreground">
              {formatRupiah(comparison.estimate.profit)}
            </span>
            .
          </p>
        ) : (
          <>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[22rem] text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted-foreground">
                    <th className="py-2 font-normal" />
                    <th className="py-2 text-right font-normal">Estimasi</th>
                    <th className="py-2 text-right font-normal">Aktual</th>
                    <th className="py-2 text-right font-normal">Selisih</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <CompareRow
                    label="Harga jual"
                    estimate={project.finance.sale}
                    actual={sale.soldPrice}
                  />
                  <CompareRow
                    label="Biaya renovasi"
                    estimate={comparison.estimate.renovation}
                    actual={comparison.actual.renovation}
                    costs
                  />
                  <CompareRow
                    label="Total biaya"
                    estimate={comparison.estimate.allIn}
                    actual={comparison.actual.allIn}
                    costs
                  />
                  <CompareRow
                    label="Laba"
                    estimate={comparison.estimate.profit}
                    actual={comparison.actual.profit}
                    strong
                  />
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              ROI aktual{" "}
              {comparison.actual.roi === null
                ? "–"
                : `${comparison.actual.roi.toFixed(1).replace(".", ",")}%`}
              {days !== null ? ` · terjual dalam ${days} hari sejak dipasarkan` : ""}
              {sale.financing ? ` · pembeli: ${sale.financing}` : ""}. Biaya aktual memakai RAB
              aktual (rencana untuk pekerjaan yang belum dicatat); cadangan tidak dihitung.
            </p>
          </>
        )}
      </div>
    </section>
  );
}

function CompareRow({
  label,
  estimate,
  actual,
  costs = false,
  strong = false,
}: {
  label: string;
  estimate: number;
  actual: number;
  costs?: boolean;
  strong?: boolean;
}) {
  const diff = actual - estimate;
  const good = costs ? diff < 0 : diff > 0;
  return (
    <tr className={strong ? "font-semibold" : undefined}>
      <td className="py-2">{label}</td>
      <td className="py-2 text-right tabular-nums">{formatRupiah(estimate)}</td>
      <td className="py-2 text-right tabular-nums">{formatRupiah(actual)}</td>
      <td
        className={cn(
          "py-2 text-right tabular-nums",
          diff === 0 ? "text-muted-foreground" : good ? "text-success" : "text-destructive",
        )}
      >
        {diff === 0 ? "–" : signed(diff)}
      </td>
    </tr>
  );
}

function MoneyField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block text-xs">
      {label}
      <div className="relative mt-2">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
          Rp
        </span>
        <FormattedNumberInput
          className="h-10 pl-10"
          value={value}
          onValueChange={(next) => onChange(Math.max(0, next))}
        />
      </div>
    </label>
  );
}

function Stat({
  label,
  value,
  tone,
  strong = false,
}: {
  label: string;
  value: string;
  tone?: "good" | "bad" | undefined;
  strong?: boolean;
}) {
  return (
    <div className={cn("rounded-lg border border-border p-3", strong && "bg-brand-soft")}>
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "mt-1 text-base font-semibold tabular-nums",
          tone === "bad" && "text-destructive",
          tone === "good" && "text-success",
          strong && "text-brand-deep",
        )}
      >
        {value}
      </dd>
    </div>
  );
}
