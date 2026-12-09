import { apiGet, apiPost } from "@/lib/api-client";
import { dashboardService } from "@/services/dashboard.service";
import type {
  Budget,
  BudgetSummaryItem,
  BudgetSummaryQuery,
  CreateBudgetPayload,
  UpdateBudgetPayload,
} from "@/types/api";

let budgetsCache: Budget[] | null = null;
const budgetSummaryCache = new Map<string, BudgetSummaryItem[]>();

function unwrapList<T>(res: T[] | { data?: T[] }): T[] {
  if (Array.isArray(res)) return res;
  return Array.isArray(res?.data) ? res.data : [];
}

function buildSummaryKey(query: BudgetSummaryQuery): string {
  return `${query.period}|${query.account_id ?? ""}|${query.category_id ?? ""}`;
}

function invalidateRelatedCaches() {
  budgetsCache = null;
  budgetSummaryCache.clear();
  dashboardService.invalidateCache();
}

export const budgetService = {
  getCached: (): Budget[] | null => budgetsCache,

  getCachedSummary: (query: BudgetSummaryQuery): BudgetSummaryItem[] | null => {
    return budgetSummaryCache.get(buildSummaryKey(query)) ?? null;
  },

  invalidateCache: () => {
    budgetsCache = null;
    budgetSummaryCache.clear();
  },

  getAll: async (): Promise<Budget[]> => {
    const res = await apiGet<Budget[] | { data?: Budget[] }>(
      "budgets",
      "findAll",
    );
    const list = unwrapList(res);
    budgetsCache = list;
    return list;
  },

  create: async (payload: CreateBudgetPayload) => {
    const created = await apiPost<Budget, CreateBudgetPayload>(
      "budgets",
      "create",
      payload,
    );
    invalidateRelatedCaches();
    return created;
  },

  update: async (payload: UpdateBudgetPayload) => {
    const updated = await apiPost<Budget, UpdateBudgetPayload>(
      "budgets",
      "update",
      payload,
    );
    invalidateRelatedCaches();
    return updated;
  },

  remove: async (id: string) => {
    const deleted = await apiPost<null, { id: string }>("budgets", "delete", {
      id,
    });
    invalidateRelatedCaches();
    return deleted;
  },

  getSummary: async (
    query: BudgetSummaryQuery,
  ): Promise<BudgetSummaryItem[]> => {
    const params: Record<string, string> = {
      period: query.period,
    };
    if (query.account_id) params.account_id = query.account_id;
    if (query.category_id) params.category_id = query.category_id;

    const res = await apiGet<
      BudgetSummaryItem[] | { data?: BudgetSummaryItem[] }
    >("budgets", "summary", params);
    const list = unwrapList(res);
    budgetSummaryCache.set(buildSummaryKey(query), list);
    return list;
  },
};
