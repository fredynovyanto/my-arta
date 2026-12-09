import { apiGet, apiPost } from "@/lib/api-client";
import { dashboardService } from "@/services/dashboard.service";
import type {
  Category,
  CreateCategoryPayload,
  UpdateCategoryPayload,
} from "@/types/api";

let categoriesCache: Category[] | null = null;

function unwrapList<T>(res: T[] | { data?: T[] }): T[] {
  if (Array.isArray(res)) return res;
  return Array.isArray(res?.data) ? res.data : [];
}

function invalidateRelatedCaches() {
  categoriesCache = null;
  dashboardService.invalidateCache();
}

export const categoryService = {
  getCached: (): Category[] | null => categoriesCache,

  invalidateCache: () => {
    categoriesCache = null;
  },

  getAll: async (): Promise<Category[]> => {
    const res = await apiGet<Category[] | { data?: Category[] }>(
      "categories",
      "findAll",
    );
    const list = unwrapList(res);
    categoriesCache = list;
    return list;
  },

  getById: (id: string) => apiGet<Category>("categories", "findById", { id }),

  create: async (payload: CreateCategoryPayload) => {
    const created = await apiPost<Category, CreateCategoryPayload>(
      "categories",
      "create",
      payload,
    );
    invalidateRelatedCaches();
    return created;
  },

  update: async (payload: UpdateCategoryPayload) => {
    const updated = await apiPost<Category, UpdateCategoryPayload>(
      "categories",
      "update",
      payload,
    );
    invalidateRelatedCaches();
    return updated;
  },

  remove: async (id: string) => {
    const deleted = await apiPost<null, { id: string }>(
      "categories",
      "delete",
      { id },
    );
    invalidateRelatedCaches();
    return deleted;
  },
};
