import { describe, expect, it } from "vitest";
import { makeProjectFromAnalysis, readFlippingProject } from "@/lib/flipping";
import { compareWithQuickAnalysis, makeQuickAnalysis } from "@/lib/quick-analysis";

const verification = { occupancy: true, access: true, documents: true };
const values = {
  salePrice: 450_000_000,
  winningPrice: 280_000_000,
  purchaseCosts: 25_000_000,
  renovationCosts: 65_000_000,
  holdingAndSaleCosts: 20_000_000,
  targetProfit: 50_000_000,
};

describe("makeQuickAnalysis", () => {
  it("menyimpan batas tawar dan keputusan analisis cepat", () => {
    const quick = makeQuickAnalysis(values, 270_000_000, verification, "2026-11-29");
    // 450 − (25 + 65 + 20) − 50 = 290 jt
    expect(quick).toMatchObject({ date: "2026-11-29", bidLimit: 290_000_000 });
    expect(quick.decision).toBe("Layak dipertimbangkan");
  });

  it("tanpa asumsi biaya lengkap, batas tawar tidak dihitung", () => {
    const quick = makeQuickAnalysis(
      { salePrice: 450_000_000, winningPrice: 280_000_000, renovationCosts: 65_000_000 },
      270_000_000,
      verification,
    );
    expect(quick.bidLimit).toBeNull();
    expect(quick.decision).toBe("");
  });
});

describe("compareWithQuickAnalysis", () => {
  const snapshot = {
    name: "Rumah Cilodong",
    location: "Depok",
    auctionLimit: 270_000_000,
    source: "Lelang BTN",
    verification,
    values,
  };

  it("proyek baru membawa angka analisis cepat dan lolos validasi", () => {
    const project = readFlippingProject(makeProjectFromAnalysis(snapshot));
    const comparison = compareWithQuickAnalysis(project);
    expect(comparison?.quick.bidLimit).toBe(290_000_000);
    expect(comparison?.rows.map((row) => row.diff)).toEqual([0, 0, 0]);
    expect(comparison?.purchaseAboveBidLimit).toBe(false);
  });

  it("menandai harga beli yang melewati batas tawar analisis cepat", () => {
    const project = makeProjectFromAnalysis(snapshot);
    const changed = {
      ...project,
      finance: { ...project.finance, purchase: 300_000_000, sale: 470_000_000 },
    };
    const comparison = compareWithQuickAnalysis(changed);
    expect(comparison?.purchaseAboveBidLimit).toBe(true);
    expect(comparison?.rows.find((row) => row.key === "sale")?.diff).toBe(20_000_000);
  });

  it("proyek lama tanpa analisis cepat tidak punya pembanding", () => {
    const project = makeProjectFromAnalysis(snapshot);
    const { quickAnalysis: _omit, ...older } = project;
    expect(compareWithQuickAnalysis(older)).toBeNull();
  });
});
