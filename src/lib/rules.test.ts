import { describe, expect, it } from "vitest";
import { batchCodeFromScan, canAccess, canLogSpoiled, demandForecast, discountFor, impactFigures, isLow, lineTotal, preorderMeter, reorderItems, spoiledThisMonth, trackStep } from "./rules";
import type { Order, Product } from "./types";

const prod = (id: number, over: Partial<Product> = {}) => ({ id, name: `P${id}`, status: "MARKET_READY", stock: 10, ...over }) as Product;

describe("page access", () => {
  it("blocks customers from admin and staff pages", () => {
    expect(canAccess("CUSTOMER", [])).toBe(false);
    expect(canAccess("CUSTOMER", ["STAFF"])).toBe(false);
  });
  it("blocks visitors who are not signed in", () => {
    expect(canAccess(null, ["CUSTOMER"])).toBe(false);
  });
  it("lets admin open every page", () => {
    expect(canAccess("ADMIN", ["STAFF"])).toBe(true);
  });
});

describe("pre-order meter", () => {
  it("shows 45 of 100 as 45%", () => {
    expect(preorderMeter(45, 100)).toEqual({ count: 45, goal: 100, pct: 45, reached: false });
  });
  it("caps the bar at 100% once the goal is passed", () => {
    expect(preorderMeter(130, 100).pct).toBe(100);
  });
});

describe("order again", () => {
  it("adds the same quantities back", () => {
    const r = reorderItems([{ productId: 1, quantity: 3, product: prod(1) }, { productId: 2, quantity: 2, product: prod(2) }], [prod(1), prod(2)]);
    expect(r.items.map((i) => [i.product.id, i.qty])).toEqual([[1, 3], [2, 2]]);
  });
  it("skips products that are sold out or not market-ready", () => {
    const r = reorderItems([{ productId: 1, quantity: 1, product: prod(1) }, { productId: 2, quantity: 1, product: prod(2) }], [prod(1, { stock: 0 }), prod(2, { status: "PILOT" })]);
    expect(r.items).toHaveLength(0);
    expect(r.skipped).toEqual(["P1", "P2"]);
  });
});

describe("low stock", () => {
  it("is low below 10 packs, not at 10", () => {
    expect(isLow({ status: "MARKET_READY", stock: 9 })).toBe(true);
    expect(isLow({ status: "MARKET_READY", stock: 10 })).toBe(false);
  });
});

describe("promo code", () => {
  it("takes 10% off with ADSSU10", () => {
    expect(discountFor([{ price: 45, qty: 4 }], 10)).toBe(18);
  });
  it("subtracts the saved discount from an order line", () => {
    expect(lineTotal({ quantity: 4, discountAmount: 18, product: { price: 45 } })).toBe(162);
  });
});

describe("demand forecast", () => {
  const o = (over: Partial<Order>) => ({ status: "PENDING", batchId: null, quantity: 10, productId: 1, product: prod(1, { name: "Catfish Crackers" }), ...over }) as Order;
  it("adds up open pre-orders not yet covered by a batch", () => {
    const r = demandForecast([o({ quantity: 30 }), o({ quantity: 20 }), o({ quantity: 99, status: "COMPLETED" }), o({ quantity: 99, batchId: 5 })]);
    expect(r).toEqual([{ name: "Catfish Crackers", packs: 50 }]);
  });
});

describe("spoilage", () => {
  const now = new Date("2026-11-14T04:00:00Z").getTime();
  it("allows logging a batch that expires within the warning days", () => {
    expect(canLogSpoiled({ expDate: "2026-11-16T00:00:00Z", isSpoiled: false }, 3, now)).toBe(true);
  });
  it("blocks a fresh batch and one already logged", () => {
    expect(canLogSpoiled({ expDate: "2027-01-01T00:00:00Z", isSpoiled: false }, 3, now)).toBe(false);
    expect(canLogSpoiled({ expDate: "2026-11-01T00:00:00Z", isSpoiled: true }, 3, now)).toBe(false);
  });
  it("counts only packs spoiled this month", () => {
    expect(spoiledThisMonth([
      { isSpoiled: true, spoiledAt: "2026-11-02T00:00:00Z", spoiledQty: 12 },
      { isSpoiled: true, spoiledAt: "2026-10-30T00:00:00Z", spoiledQty: 40 },
    ], now)).toBe(12);
  });
});

describe("order tracking", () => {
  it("goes Pending, Processing, Ready for Pickup", () => {
    expect([trackStep("PENDING"), trackStep("PROCESSING"), trackStep("READY")]).toEqual([0, 1, 2]);
  });
});

describe("impactFigures", () => {
  it("formats the CAFPI figures for the Impact page", () => {
    const f = impactFigures({ impact_farmers: "150", impact_msme: "12", impact_raw_kg: "5000", impact_innovations: "7" });
    expect(f.map((x) => x.value)).toEqual(["150", "12", "5,000 kg", "7"]);
    expect(f[3]!.hint).toBe("7 priority commodities");
  });
  it("shows a dash instead of inventing a number when a figure is missing", () => {
    expect(impactFigures({ impact_farmers: "", impact_msme: "abc" }).map((x) => x.value)).toEqual(["-", "-", "-", "-"]);
  });
});

describe("batchCodeFromScan", () => {
  it("takes the last part of a trace URL", () => {
    expect(batchCodeFromScan("https://adssucafpicenter.lovable.app/trace/CCM-DEMO-001")).toBe("CCM-DEMO-001");
  });
  it("ignores a trailing slash and query string in the URL", () => {
    expect(batchCodeFromScan("https://example.com/trace/KJ-002/?utm=label")).toBe("KJ-002");
  });
  it("uses plain text directly", () => {
    expect(batchCodeFromScan("  CCM-DEMO-001 ")).toBe("CCM-DEMO-001");
  });
  it("rejects text that is not a batch code", () => {
    expect(batchCodeFromScan("hello world")).toBeNull();
    expect(batchCodeFromScan("")).toBeNull();
    expect(batchCodeFromScan("https://example.com/")).toBeNull();
  });
});
