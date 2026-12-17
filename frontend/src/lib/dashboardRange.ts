
export type DashboardRange = "this_week" | "this_month" | "last_month" | "custom";

export type DashboardRangeSelection = {
  range: DashboardRange;
  startDate: string;
  endDate: string;
};

export type AnalyticsRange = DashboardRange | "this_year";

export type AnalyticsRangeSelection = Omit<DashboardRangeSelection, "range"> & {
  range: AnalyticsRange;
};

const DEFAULT_RANGE: DashboardRangeSelection = {
  range: "this_month",
  startDate: "",
  endDate: "",
};

const RANGES = new Set<string>(["this_week", "this_month", "last_month", "custom"]);
const ANALYTICS_RANGES = new Set<string>(["this_week", "this_month", "last_month", "this_year", "custom"]);

function storageKey(userId: string, scope: "home" | "analytics" = "home") {
  return scope === "analytics" ? `pfa-analytics-range:${userId}` : `pfa-dashboard-range:${userId}`;
}

function calendarDate(value: unknown) {
  if (value === "") return "";
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return value;
}

function readRange<T extends AnalyticsRange>(
  userId: string | undefined,
  scope: "home" | "analytics",
  allowed: Set<string>,
): Omit<DashboardRangeSelection, "range"> & { range: T } {
  const DEFAULT = { ...DEFAULT_RANGE };

  if (!userId || typeof sessionStorage === "undefined") {
    return DEFAULT as Omit<DashboardRangeSelection, "range"> & { range: T };
  }

  try {
    const raw = sessionStorage.getItem(storageKey(userId, scope));
    if (!raw) return DEFAULT as Omit<DashboardRangeSelection, "range"> & { range: T };

    const parsed = JSON.parse(raw) as {
      range?: unknown;
      startDate?: unknown;
      endDate?: unknown;
    };

    if (typeof parsed.range !== "string" || !allowed.has(parsed.range)) {
      return DEFAULT as Omit<DashboardRangeSelection, "range"> & { range: T };
    }

    const startDate = calendarDate(parsed.startDate ?? "");
    const endDate = calendarDate(parsed.endDate ?? "");

    if (startDate === null || endDate === null) {
      return DEFAULT as Omit<DashboardRangeSelection, "range"> & { range: T };
    }

    return {
      range: parsed.range as T,
      startDate,
      endDate,
    };
  } catch {
    return DEFAULT as Omit<DashboardRangeSelection, "range"> & { range: T };
  }
}

function writeRange(
  userId: string,
  scope: "home" | "analytics",
  value: AnalyticsRangeSelection,
) {
  try {
    sessionStorage.setItem(
      storageKey(userId, scope),
      JSON.stringify({
        range: value.range,
        startDate: value.startDate,
        endDate: value.endDate,
      }),
    );
  } catch {
    // The page still works when browser storage is unavailable.
  }
}

export function readDashboardRange(userId: string | undefined): DashboardRangeSelection {
  return readRange<DashboardRange>(userId, "home", RANGES);
}

export function writeDashboardRange(userId: string, value: DashboardRangeSelection) {
  writeRange(userId, "home", value);
}

export function readAnalyticsRange(userId: string | undefined): AnalyticsRangeSelection {
  return readRange<AnalyticsRange>(userId, "analytics", ANALYTICS_RANGES);
}

export function writeAnalyticsRange(userId: string, value: AnalyticsRangeSelection) {
  writeRange(userId, "analytics", value);
}
