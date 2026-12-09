import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const MOCK_API_URL = "https://script.google.com/macros/s/mock-deploy/exec";

describe("api-client", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("VITE_GAS_API_URL", MOCK_API_URL);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("apiGet membentuk query parameter dengan benar dan mengabaikan parameter kosong", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      json: async () => ({
        success: true,
        status: 200,
        message: "OK",
        data: [{ id: "ACC000001" }],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { apiGet } = await import("@/lib/api-client");
    const data = await apiGet("budgets", "summary", {
      period: "2026-12",
      account_id: undefined,
      category_id: "",
    });

    expect(data).toEqual([{ id: "ACC000001" }]);
    const [calledUrl, options] = fetchMock.mock.calls[0] as [
      string,
      RequestInit,
    ];
    const parsedUrl = new URL(calledUrl);
    expect(parsedUrl.searchParams.get("resource")).toBe("budgets");
    expect(parsedUrl.searchParams.get("action")).toBe("summary");
    expect(parsedUrl.searchParams.get("period")).toBe("2026-12");
    expect(parsedUrl.searchParams.has("account_id")).toBe(false);
    expect(parsedUrl.searchParams.has("category_id")).toBe(false);
    expect(options.method).toBe("GET");
  });

  it("apiPost mengirim text/plain;charset=utf-8 dengan body JSON yang menyertakan resource & action", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      json: async () => ({
        success: true,
        status: 200,
        message: "Created",
        data: { id: "EXP000001" },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { apiPost } = await import("@/lib/api-client");
    const result = await apiPost("expenses", "create", {
      date: "2026-12-09",
      account_id: "ACC000001",
      category_id: "CAT000001",
      amount: 50000,
    });

    expect(result).toEqual({ id: "EXP000001" });
    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(options.method).toBe("POST");
    expect(options.headers).toEqual({
      "Content-Type": "text/plain;charset=utf-8",
    });
    expect(JSON.parse(options.body as string)).toEqual({
      resource: "expenses",
      action: "create",
      date: "2026-12-09",
      account_id: "ACC000001",
      category_id: "CAT000001",
      amount: 50000,
    });
  });

  it("melempar ApiClientError saat server merespons success: false", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 400,
      json: async () => ({
        success: false,
        status: 400,
        message: "Insufficient balance.",
        errors: [{ field: "amount", message: "Saldo tidak cukup" }],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { apiPost, ApiClientError } = await import("@/lib/api-client");

    await expect(
      apiPost("expenses", "create", { amount: 99999999 }),
    ).rejects.toMatchObject({
      name: "ApiClientError",
      message: "Insufficient balance.",
      status: 400,
      errors: [{ field: "amount", message: "Saldo tidak cukup" }],
    });

    await expect(
      apiPost("expenses", "create", { amount: 99999999 }),
    ).rejects.toBeInstanceOf(ApiClientError);
  });

  it("melempar Error jika VITE_GAS_API_URL belum dikonfigurasi", async () => {
    vi.stubEnv("VITE_GAS_API_URL", "");
    const { apiGet } = await import("@/lib/api-client");

    await expect(apiGet("accounts")).rejects.toThrow(
      "VITE_GAS_API_URL belum dikonfigurasi",
    );
  });
});
