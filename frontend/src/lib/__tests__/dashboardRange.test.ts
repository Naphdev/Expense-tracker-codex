import { beforeEach, describe, expect, it } from "vitest";
import { readAnalyticsRange, readDashboardRange, writeAnalyticsRange, writeDashboardRange } from "../dashboardRange";

describe("dashboard range session", () => {
  beforeEach(() => sessionStorage.clear());

  it("returns this month when nothing is stored", () => {
    expect(readDashboardRange("user-1")).toEqual({ range: "this_month", startDate: "", endDate: "" });
  });

  it("keeps a custom range for the same user and ignores another user", () => {
    writeDashboardRange("user-1", { range: "custom", startDate: "2026-01-02", endDate: "2026-01-20" });
    expect(readDashboardRange("user-1")).toEqual({ range: "custom", startDate: "2026-01-02", endDate: "2026-01-20" });
    expect(readDashboardRange("user-2")).toEqual({ range: "this_month", startDate: "", endDate: "" });
  });

  it("falls back when the stored range or dates are invalid", () => {
    sessionStorage.setItem("pfa-dashboard-range:user-1", JSON.stringify({ range: "this_year", startDate: "2026-01-02", endDate: "2026-01-20" }));
    expect(readDashboardRange("user-1").range).toBe("this_month");

    sessionStorage.setItem("pfa-dashboard-range:user-1", JSON.stringify({ range: "custom", startDate: "2026-02-31", endDate: "2026-03-01" }));
    expect(readDashboardRange("user-1")).toEqual({ range: "this_month", startDate: "", endDate: "" });

    sessionStorage.setItem("pfa-dashboard-range:user-1", "{");
    expect(readDashboardRange("user-1").range).toBe("this_month");
  });

  it("keeps the analytics year range separate from home", () => {
    writeAnalyticsRange("user-1", { range: "this_year", startDate: "", endDate: "" });
    expect(readAnalyticsRange("user-1").range).toBe("this_year");
    expect(readDashboardRange("user-1").range).toBe("this_month");
  });
});
