import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { API_URL } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";

export interface ApiErrorBody {
  error?: { status: number; message: string; fields?: Record<string, string> };
}

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { Accept: "application/json" },
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const method = (config.method ?? "get").toLowerCase();
  if (!["get", "head", "options"].includes(method)) {
    const csrf = useAuthStore.getState().csrfToken;
    if (csrf) config.headers.set("X-CSRF-Token", csrf);
  }
  return config;
});

let refreshing: Promise<void> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorBody>) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
    // 419 — CSRF-токен устарел: обновляем сессию и повторяем запрос один раз
    if (error.response?.status === 419 && original && !original._retried) {
      original._retried = true;
      refreshing ??= api
        .get("/auth/me")
        .then((r) => useAuthStore.getState().setSession(r.data.data.user, r.data.data.csrf_token))
        .finally(() => {
          refreshing = null;
        });
      await refreshing;
      return api(original);
    }
    if (error.response?.status === 401 && original?.url !== "/auth/login") {
      useAuthStore.getState().clear();
    }
    return Promise.reject(error);
  },
);

/** Человекочитаемое сообщение об ошибке API. */
export function errorMessage(error: unknown, fallback = "Не удалось выполнить запрос"): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    if (!error.response) return "Сервер недоступен. Проверьте, что backend запущен";
    return error.response.data?.error?.message ?? fallback;
  }
  return fallback;
}

export function fieldErrors(error: unknown): Record<string, string> {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    return error.response?.data?.error?.fields ?? {};
  }
  return {};
}

export function errorStatus(error: unknown): number | null {
  return axios.isAxiosError(error) ? (error.response?.status ?? null) : null;
}
