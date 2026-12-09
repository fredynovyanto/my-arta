import { apiGet } from "@/lib/api-client";
import type { DashboardData } from "@/types/api";

const dashboardCache = new Map<string, DashboardData>();

function buildKey(
  start_date: string,
  end_date: string,
  period?: string,
): string {
  return `${start_date}|${end_date}|${period ?? ""}`;
}

export const dashboardService = {
  getCached: (
    start_date: string,
    end_date: string,
    period?: string,
  ): DashboardData | null => {
    return dashboardCache.get(buildKey(start_date, end_date, period)) ?? null;
  },

  invalidateCache: () => {
    dashboardCache.clear();
  },

  getSummary: async (start_date: string, end_date: string, period?: string) => {
    const data = await apiGet<DashboardData>("dashboard", "summary", {
      start_date,
      end_date,
      period,
    });
    dashboardCache.set(buildKey(start_date, end_date, period), data);
    return data;
  },
};
