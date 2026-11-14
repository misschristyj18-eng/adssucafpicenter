import { describe, expect, it } from "vitest";
import { canAccess, preorderMeter, reorderItems } from "./rules";
import type { Product } from "./types";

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
