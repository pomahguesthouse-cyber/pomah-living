import { CheckCircle2, Circle, TriangleAlert } from "lucide-react";
import type { FlippingProject } from "@/lib/flipping";
import { formatTanggal } from "@/lib/format-date";
import { compareWithQuickAnalysis } from "@/lib/quick-analysis";
import { checkItems } from "@/lib/simulation";
import { cn } from "@/lib/utils";

/** Ringkas agar tabel muat di layar HP: "Rp480 jt". */
const juta = (value: number) =>
  `Rp${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(value / 1_000_000)} jt`;
const signed = (value: number) =>
  `${value > 0 ? "+" : value < 0 ? "−" : ""}${juta(Math.abs(value))}`;

/** Angka analisis cepat yang dibawa ke proyek, dibandingkan dengan angka analisis lengkap. */
export function QuickAnalysisSummary({ project }: { project: FlippingProject }) {
  const comparison = compareWithQuickAnalysis(project);
  if (!comparison) return null;
  const { quick, rows, purchaseAboveBidLimit } = comparison;
  return (
    <div
      className="mt-3 rounded-md border border-border bg-background p-3"
      data-testid="quick-analysis"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-xs font-semibold">Dari analisis cepat</p>
        <p className="text-[11px] text-muted-foreground">
          {formatTanggal(quick.date, { fallback: "" })}
          {quick.decision ? ` · ${quick.decision}` : ""}
        </p>
      </div>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[18rem] whitespace-nowrap text-xs">
          <thead>
            <tr className="text-left text-[11px] text-muted-foreground">
              <th className="py-1 font-normal" />
              <th className="py-1 pl-3 text-right font-normal">Cepat</th>
              <th className="py-1 pl-3 text-right font-normal">Sekarang</th>
              <th className="py-1 pl-3 text-right font-normal">Selisih</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={row.key}>
                <td className="py-1.5">{row.label}</td>
                <td className="py-1.5 pl-3 text-right tabular-nums">{juta(row.quick)}</td>
                <td className="py-1.5 pl-3 text-right tabular-nums">{juta(row.current)}</td>
                <td
                  className={cn(
                    "py-1.5 pl-3 text-right tabular-nums",
                    row.diff === 0 && "text-muted-foreground",
                  )}
                >
                  {row.diff === 0 ? "–" : signed(row.diff)}
                </td>
              </tr>
            ))}
            {quick.bidLimit !== null && (
              <tr className="font-semibold">
                <td className="py-1.5">Batas tawar</td>
                <td className="py-1.5 pl-3 text-right tabular-nums">{juta(quick.bidLimit)}</td>
                <td
                  colSpan={2}
                  className="whitespace-normal py-1.5 pl-3 text-right text-[11px] font-normal text-muted-foreground"
                >
                  dengan target laba {juta(quick.targetProfit ?? 0)}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        {checkItems.map((item) => (
          <li key={item.key} className="flex items-center gap-1">
            {quick.verification[item.key] ? (
              <CheckCircle2 className="size-3.5 text-success" aria-hidden="true" />
            ) : (
              <Circle className="size-3.5" aria-hidden="true" />
            )}
            {item.label}
            <span className="sr-only">
              {quick.verification[item.key] ? "sudah dicek" : "belum dicek"}
            </span>
          </li>
        ))}
      </ul>
      {purchaseAboveBidLimit && (
        <p className="mt-2 flex items-start gap-1.5 text-[11px] text-warning">
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          Harga beli proyek melewati batas tawar analisis cepat. Pastikan laba masih sesuai target.
        </p>
      )}
      <p className="mt-2 text-[11px] leading-4 text-muted-foreground">
        Angka ini titik awal. Perbarui setelah survei, pembanding harga, dan RAB rinci.
      </p>
    </div>
  );
}
