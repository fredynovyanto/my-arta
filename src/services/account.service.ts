import { apiGet, apiPost } from "@/lib/api-client";
import { dashboardService } from "@/services/dashboard.service";
import type {
  Account,
  CreateAccountPayload,
  UpdateAccountPayload,
} from "@/types/api";

let accountsCache: Account[] | null = null;

function unwrapList<T>(res: T[] | { data?: T[] }): T[] {
  if (Array.isArray(res)) return res;
  return Array.isArray(res?.data) ? res.data : [];
}

function invalidateRelatedCaches() {
  accountsCache = null;
  dashboardService.invalidateCache();
}

export const accountService = {
  getCached: (): Account[] | null => accountsCache,

  invalidateCache: () => {
    accountsCache = null;
  },

  getAll: async (): Promise<Account[]> => {
    const res = await apiGet<Account[] | { data?: Account[] }>(
      "accounts",
      "findAll",
    );
    const list = unwrapList(res);
    accountsCache = list;
    return list;
  },

  getById: (id: string) => apiGet<Account>("accounts", "findById", { id }),

  create: async (payload: CreateAccountPayload) => {
    const created = await apiPost<Account, CreateAccountPayload>(
      "accounts",
      "create",
      payload,
    );
    invalidateRelatedCaches();
    return created;
  },

  update: async (payload: UpdateAccountPayload) => {
    const updated = await apiPost<Account, UpdateAccountPayload>(
      "accounts",
      "update",
      payload,
    );
    invalidateRelatedCaches();
    return updated;
  },

  remove: async (id: string) => {
    const deleted = await apiPost<null, { id: string }>("accounts", "delete", {
      id,
    });
    invalidateRelatedCaches();
    return deleted;
  },
};
