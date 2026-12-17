import { describe, expect, it } from "vitest";
import { pageSizeForViewport, pageWindow, paginate } from "../paging";

describe("pageSizeForViewport", () => {
  it("fits a phone, tablet, and desktop without a long list", () => {
    expect(pageSizeForViewport(390, 844, "rows")).toBe(6);
    expect(pageSizeForViewport(390, 700, "rows")).toBe(5);
    expect(pageSizeForViewport(768, 1024, "rows")).toBe(8);
    expect(pageSizeForViewport(1440, 900, "rows")).toBe(10);
    expect(pageSizeForViewport(1440, 800, "rows")).toBe(8);
    expect(pageSizeForViewport(1920, 1080, "rows")).toBe(12);
  });

  it("uses fewer taller cards and fills grid rows", () => {
    expect(pageSizeForViewport(390, 844, "cards")).toBe(4);
    expect(pageSizeForViewport(390, 700, "cards")).toBe(3);
    expect(pageSizeForViewport(1280, 1100, "cards")).toBe(6);
    expect(pageSizeForViewport(390, 844, "grid")).toBe(5);
    expect(pageSizeForViewport(800, 900, "grid")).toBe(6);
    expect(pageSizeForViewport(1280, 1100, "grid")).toBe(8);
    expect(pageSizeForViewport(390, 844, "board")).toBe(4);
    expect(pageSizeForViewport(800, 900, "board")).toBe(6);
    expect(pageSizeForViewport(1440, 1100, "board")).toBe(9);
  });

  it("keeps compact, table, and widget lists short", () => {
    expect(pageSizeForViewport(390, 844, "compact")).toBe(6);
    expect(pageSizeForViewport(1440, 900, "table")).toBe(10);
    expect(pageSizeForViewport(390, 844, "widget")).toBe(4);
    expect(pageSizeForViewport(1440, 900, "widget")).toBe(5);
  });
});

describe("paginate", () => {
  const items = Array.from({ length: 25 }, (_, index) => index + 1);

  it("returns the requested page window", () => {
    const page = paginate(items, 2, 10);
    expect(page.items).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
    expect(page).toMatchObject({ total: 25, pages: 3, page: 2, from: 11, to: 20 });
  });

  it("clamps a page past the end and an empty list", () => {
    expect(paginate(items, 9, 10)).toMatchObject({ page: 3, from: 21, to: 25, items: [21, 22, 23, 24, 25] });
    expect(paginate([], 3, 10)).toMatchObject({ page: 1, pages: 1, from: 0, to: 0, items: [] });
  });
});

describe("pageWindow", () => {
  it("lists every page when they fit", () => {
    expect(pageWindow(2, 3, 5)).toEqual([1, 2, 3]);
  });

  it("collapses distant pages", () => {
    expect(pageWindow(1, 10, 5)).toEqual([1, 2, 3, 4, "gap", 10]);
    expect(pageWindow(5, 10, 5)).toEqual([1, "gap", 4, 5, 6, "gap", 10]);
  });
});
