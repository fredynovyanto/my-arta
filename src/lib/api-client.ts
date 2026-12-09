import type { ApiErrorDetail, ApiResponse } from "@/types/api";

const BASE_URL = import.meta.env.VITE_GAS_API_URL as string;

export class ApiClientError extends Error {
  status: number;
  errors: ApiErrorDetail[];

  constructor(message: string, status = 400, errors: ApiErrorDetail[] = []) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.errors = errors;
  }
}

function assertBaseUrl(): string {
  if (!BASE_URL) {
    throw new Error("VITE_GAS_API_URL belum dikonfigurasi di file .env");
  }
  return BASE_URL;
}

async function parseApiResponse<T>(res: Response): Promise<T> {
  let json: ApiResponse<T>;

  try {
    json = (await res.json()) as ApiResponse<T>;
  } catch {
    throw new ApiClientError(
      "Respons server tidak valid atau bukan JSON.",
      res.status || 500,
    );
  }

  if (!json.success) {
    throw new ApiClientError(
      json.message || "Terjadi kesalahan pada server.",
      json.status || 400,
      json.errors || [],
    );
  }

  return json.data;
}

export async function apiGet<T>(
  resource: string,
  action = "findAll",
  params: Record<string, string | number | undefined> = {},
): Promise<T> {
  const url = new URL(assertBaseUrl());
  url.searchParams.set("resource", resource);
  url.searchParams.set("action", action);

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, String(value));
    }
  });

  const res = await fetch(url.toString(), {
    method: "GET",
    redirect: "follow",
  });

  return parseApiResponse<T>(res);
}

export async function apiPost<T, P extends object = Record<string, unknown>>(
  resource: string,
  action: string,
  payload: P,
): Promise<T> {
  const res = await fetch(assertBaseUrl(), {
    method: "POST",
    redirect: "follow",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify({
      resource,
      action,
      ...payload,
    }),
  });

  return parseApiResponse<T>(res);
}
