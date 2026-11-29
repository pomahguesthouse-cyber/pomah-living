import { describe, expect, it } from "vitest";
import { calculateFlipping, makeFlippingProject, type RabItem } from "@/lib/flipping";
import {
  compareActualResult,
  daysOnMarket,
  projectedRab,
  summarizeRabActuals,
} from "@/lib/actuals";

const item = (patch: Partial<RabItem>): RabItem => ({
  id: String(Math.random()),
  name: "Pekerjaan",
  group: "Struktur",
  volume: 10,
  unit: "m²",
  price: 1_000_000,
  ...patch,
});

describe("summarizeRabActuals", () => {
  it("membandingkan aktual hanya dengan rencana item yang sudah tercatat", () => {
    const rab = [
      item({ actual: 12_000_000 }), // rencana 10 jt
      item({ group: "Finishing", price: 500_000 }), // rencana 5 jt, belum tercatat
    ];
    const summary = summarizeRabActuals(rab);
    expect(summary).toMatchObject({
      planned: 15_000_000,
      actual: 12_000_000,
      plannedRecorded: 10_000_000,
      projected: 17_000_000,
      recorded: 1,
      items: 2,
      variance: 2_000_000,
    });
    expect(summary.groups.map((row) => row.group)).toEqual(["Struktur", "Finishing"]);
  });

  it("biaya aktual nol tetap dihitung tercatat", () => {
    expect(summarizeRabActuals([item({ actual: 0 })]).recorded).toBe(1);
  });
});

describe("compareActualResult", () => {
  it("belum ada hasil aktual sebelum terjual", () => {
    const project = makeFlippingProject("cibinong");
    expect(compareActualResult(project).actual).toBeNull();
  });

  it("memakai harga terjual dan RAB aktual, tanpa cadangan", () => {
    const base = makeFlippingProject("cibinong");
    const project = {
      ...base,
      rab: base.rab.map((row, index) => (index === 0 ? { ...row, actual: 0 } : row)),
      saleActual: {
        listPrice: base.finance.sale,
        listedDate: "2027-01-01",
        soldPrice: base.finance.sale + 20_000_000,
        soldDate: "2027-02-15",
        financing: "KPR BTN" as const,
      },
    };
    const result = compareActualResult(project);
    const expected = calculateFlipping(
      { ...project.finance, sale: project.finance.sale + 20_000_000, reserve: 0 },
      projectedRab(project.rab),
    );
    expect(result.actual?.profit).toBe(expected.profit);
    expect(result.saleDiff).toBe(20_000_000);
    expect(result.profitDiff).toBeGreaterThan(0);
  });
});

describe("daysOnMarket", () => {
  it("menghitung hari antara tayang dan terjual", () => {
    expect(daysOnMarket("2027-01-01", "2027-02-15")).toBe(45);
    expect(daysOnMarket("", "2027-02-15")).toBeNull();
    expect(daysOnMarket("2027-03-01", "2027-02-15")).toBeNull();
  });
});
