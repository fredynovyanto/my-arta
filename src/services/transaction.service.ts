import { apiGet, apiPost } from "@/lib/api-client";
import { accountService } from "@/services/account.service";
import { dashboardService } from "@/services/dashboard.service";
import type {
  CreateTransactionPayload,
  CreateTransferPayload,
  Expense,
  Income,
  Transfer,
  UpdateTransactionPayload,
  UpdateTransferPayload,
} from "@/types/api";

let incomesCache: Income[] | null = null;
let expensesCache: Expense[] | null = null;
let transfersCache: Transfer[] | null = null;

function unwrapList<T>(res: T[] | { data?: T[] }): T[] {
  if (Array.isArray(res)) return res;
  return Array.isArray(res?.data) ? res.data : [];
}

function invalidateBalanceAndDashboardCaches() {
  accountService.invalidateCache();
  dashboardService.invalidateCache();
}

export const incomeService = {
  getCached: (): Income[] | null => incomesCache,

  invalidateCache: () => {
    incomesCache = null;
  },

  getAll: async (): Promise<Income[]> => {
    const res = await apiGet<Income[] | { data?: Income[] }>(
      "incomes",
      "findAll",
    );
    const list = unwrapList(res);
    incomesCache = list;
    return list;
  },

  create: async (payload: CreateTransactionPayload) => {
    const created = await apiPost<Income, CreateTransactionPayload>(
      "incomes",
      "create",
      payload,
    );
    incomesCache = null;
    invalidateBalanceAndDashboardCaches();
    return created;
  },

  update: async (payload: UpdateTransactionPayload) => {
    const updated = await apiPost<Income, UpdateTransactionPayload>(
      "incomes",
      "update",
      payload,
    );
    incomesCache = null;
    invalidateBalanceAndDashboardCaches();
    return updated;
  },

  remove: async (id: string) => {
    const deleted = await apiPost<null, { id: string }>("incomes", "delete", {
      id,
    });
    incomesCache = null;
    invalidateBalanceAndDashboardCaches();
    return deleted;
  },
};

export const expenseService = {
  getCached: (): Expense[] | null => expensesCache,

  invalidateCache: () => {
    expensesCache = null;
  },

  getAll: async (): Promise<Expense[]> => {
    const res = await apiGet<Expense[] | { data?: Expense[] }>(
      "expenses",
      "findAll",
    );
    const list = unwrapList(res);
    expensesCache = list;
    return list;
  },

  create: async (payload: CreateTransactionPayload) => {
    const created = await apiPost<Expense, CreateTransactionPayload>(
      "expenses",
      "create",
      payload,
    );
    expensesCache = null;
    invalidateBalanceAndDashboardCaches();
    return created;
  },

  update: async (payload: UpdateTransactionPayload) => {
    const updated = await apiPost<Expense, UpdateTransactionPayload>(
      "expenses",
      "update",
      payload,
    );
    expensesCache = null;
    invalidateBalanceAndDashboardCaches();
    return updated;
  },

  remove: async (id: string) => {
    const deleted = await apiPost<null, { id: string }>("expenses", "delete", {
      id,
    });
    expensesCache = null;
    invalidateBalanceAndDashboardCaches();
    return deleted;
  },
};

export const transferService = {
  getCached: (): Transfer[] | null => transfersCache,

  invalidateCache: () => {
    transfersCache = null;
  },

  getAll: async (): Promise<Transfer[]> => {
    const res = await apiGet<Transfer[] | { data?: Transfer[] }>(
      "transfers",
      "findAll",
    );
    const list = unwrapList(res);
    transfersCache = list;
    return list;
  },

  create: async (payload: CreateTransferPayload) => {
    const created = await apiPost<Transfer, CreateTransferPayload>(
      "transfers",
      "create",
      payload,
    );
    transfersCache = null;
    invalidateBalanceAndDashboardCaches();
    return created;
  },

  update: async (payload: UpdateTransferPayload) => {
    const updated = await apiPost<Transfer, UpdateTransferPayload>(
      "transfers",
      "update",
      payload,
    );
    transfersCache = null;
    invalidateBalanceAndDashboardCaches();
    return updated;
  },

  remove: async (id: string) => {
    const deleted = await apiPost<null, { id: string }>("transfers", "delete", {
      id,
    });
    transfersCache = null;
    invalidateBalanceAndDashboardCaches();
    return deleted;
  },
};
