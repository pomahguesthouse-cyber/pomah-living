import {
  calculateFlipping,
  rabTotal,
  workGroups,
  type FlippingProject,
  type RabItem,
} from "@/lib/flipping";

/**
 * Realisasi proyek: biaya aktual renovasi per item RAB dan hasil penjualan nyata,
 * dibandingkan dengan estimasi di tahap Analisis.
 */

const planned = (item: RabItem) => item.volume * item.price;

export type RabActualSummary = {
  planned: number;
  /** Jumlah biaya aktual yang sudah dicatat. */
  actual: number;
  /** Rencana dari item yang sudah punya biaya aktual, untuk selisih yang adil. */
  plannedRecorded: number;
  /** Proyeksi akhir: aktual bila tercatat, rencana bila belum. */
  projected: number;
  recorded: number;
  items: number;
  /** Aktual − rencana pada item yang tercatat; positif berarti boros. */
  variance: number;
  groups: {
    group: (typeof workGroups)[number];
    planned: number;
    actual: number;
    recorded: number;
    items: number;
  }[];
};

export function summarizeRabActuals(rab: RabItem[]): RabActualSummary {
  const relevant = rab.filter((item) => planned(item) > 0 || item.actual !== undefined);
  const recordedItems = relevant.filter((item) => item.actual !== undefined);
  const actual = recordedItems.reduce((sum, item) => sum + (item.actual ?? 0), 0);
  const plannedRecorded = recordedItems.reduce((sum, item) => sum + planned(item), 0);
  const total = rabTotal(rab);
  return {
    planned: total,
    actual,
    plannedRecorded,
    projected: total - plannedRecorded + actual,
    recorded: recordedItems.length,
    items: relevant.length,
    variance: actual - plannedRecorded,
    groups: workGroups
      .map((group) => {
        const rows = relevant.filter((item) => item.group === group);
        return {
          group,
          planned: rows.reduce((sum, item) => sum + planned(item), 0),
          actual: rows.reduce((sum, item) => sum + (item.actual ?? 0), 0),
          recorded: rows.filter((item) => item.actual !== undefined).length,
          items: rows.length,
        };
      })
      .filter((row) => row.items > 0),
  };
}

/** RAB dengan biaya aktual menggantikan rencana pada item yang sudah tercatat. */
export function projectedRab(rab: RabItem[]): RabItem[] {
  return rab.map((item) =>
    item.actual === undefined ? item : { ...item, volume: 1, price: item.actual },
  );
}

/**
 * Laba aktual vs estimasi. Estimasi memakai target harga jual dan RAB rencana.
 * Aktual memakai harga terjual dan RAB aktual (rencana untuk item yang belum tercatat);
 * cadangan tidak dihitung karena biaya tak terduga sudah masuk biaya aktual.
 * null bila belum terjual.
 */
export function compareActualResult(project: FlippingProject) {
  const estimate = calculateFlipping(project.finance, project.rab);
  const sold = project.saleActual?.soldPrice ?? 0;
  if (sold <= 0) return { estimate, actual: null, profitDiff: null, saleDiff: null };
  const actual = calculateFlipping(
    { ...project.finance, sale: sold, reserve: 0 },
    projectedRab(project.rab),
  );
  return {
    estimate,
    actual,
    profitDiff: actual.profit - estimate.profit,
    saleDiff: sold - project.finance.sale,
  };
}

/** Lama terjual sejak dipasarkan, dalam hari; null bila tanggal belum lengkap. */
export function daysOnMarket(listedDate: string, soldDate: string): number | null {
  const parse = (value: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(`${value}T00:00:00Z`) : NaN;
  const start = parse(listedDate);
  const end = parse(soldDate);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return null;
  return Math.round((end - start) / 86_400_000);
}
