import { z } from "zod";
import type { FlippingProject } from "@/lib/flipping";
import {
  calculateSimulation,
  getDecision,
  type SimulationValues,
  type Verification,
} from "@/lib/simulation";

/**
 * Analisis cepat (halaman Analisis aset) → analisis lengkap (halaman proyek).
 * Angka analisis cepat disimpan di proyek sebagai titik awal agar flipper bisa melihat
 * bagaimana estimasi berubah setelah survei, pembanding, dan RAB rinci.
 */

const amount = z.number().finite().min(0).max(1_000_000_000_000);
export const quickAnalysisSchema = z.object({
  /** Tanggal analisis cepat, "YYYY-MM-DD". */
  date: z.string().max(20),
  salePrice: amount,
  winningPrice: amount,
  renovationCosts: amount,
  purchaseCosts: amount.optional(),
  holdingAndSaleCosts: amount.optional(),
  targetProfit: amount.optional(),
  /** Batas tawar dari analisis cepat; null bila asumsi biaya belum lengkap. */
  bidLimit: z.number().finite().nullable(),
  decision: z.string().max(80),
  verification: z.object({ occupancy: z.boolean(), access: z.boolean(), documents: z.boolean() }),
});
export type QuickAnalysis = z.infer<typeof quickAnalysisSchema>;

type QuickValues = Pick<SimulationValues, "salePrice" | "winningPrice" | "renovationCosts"> &
  Partial<SimulationValues>;

const isComplete = (values: QuickValues): values is SimulationValues =>
  values.purchaseCosts !== undefined &&
  values.holdingAndSaleCosts !== undefined &&
  values.targetProfit !== undefined;

export function makeQuickAnalysis(
  values: QuickValues,
  auctionLimit: number,
  verification: Verification,
  date = new Date().toISOString().slice(0, 10),
): QuickAnalysis {
  const complete = isComplete(values);
  return {
    date,
    salePrice: values.salePrice,
    winningPrice: values.winningPrice,
    renovationCosts: values.renovationCosts,
    ...(values.purchaseCosts !== undefined ? { purchaseCosts: values.purchaseCosts } : {}),
    ...(values.holdingAndSaleCosts !== undefined
      ? { holdingAndSaleCosts: values.holdingAndSaleCosts }
      : {}),
    ...(values.targetProfit !== undefined ? { targetProfit: values.targetProfit } : {}),
    bidLimit: complete ? calculateSimulation(values).bidLimit : null,
    decision: complete ? getDecision(values, auctionLimit, verification).label : "",
    verification: { ...verification },
  };
}

export type QuickComparisonRow = {
  key: "sale" | "purchase" | "renovation";
  label: string;
  quick: number;
  current: number;
  diff: number;
};

/** Perbandingan angka analisis cepat dengan angka proyek saat ini. */
export function compareWithQuickAnalysis(project: FlippingProject) {
  const quick = project.quickAnalysis;
  if (!quick) return null;
  const renovation = project.rab.reduce((sum, item) => sum + item.volume * item.price, 0);
  const rows: QuickComparisonRow[] = [
    {
      key: "sale",
      label: "Harga jual",
      quick: quick.salePrice,
      current: project.finance.sale,
      diff: 0,
    },
    {
      key: "purchase",
      label: "Harga beli / menang",
      quick: quick.winningPrice,
      current: project.finance.purchase,
      diff: 0,
    },
    {
      key: "renovation",
      label: "RAB renovasi",
      quick: quick.renovationCosts,
      current: renovation,
      diff: 0,
    },
  ].map((row) => ({ ...row, diff: row.current - row.quick }) as QuickComparisonRow);
  return {
    quick,
    rows,
    /** Harga beli proyek melewati batas tawar analisis cepat. */
    purchaseAboveBidLimit: quick.bidLimit !== null && project.finance.purchase > quick.bidLimit,
  };
}
