import type { ApiResponse } from "@/types/api";

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api/v1";

export async function apiGet<T>(path: string, query?: URLSearchParams): Promise<T> {
  const url = `${API_BASE_URL}${path}${query && query.toString() ? `?${query.toString()}` : ""}`;
  const response = await fetch(url, {
    headers: { Accept: "application/json" }
  });

  const body = (await response.json()) as ApiResponse<T>;

  if (!response.ok || !body.success) {
    const message = body.success ? "Request failed" : body.error.message;
    throw new Error(message);
  }

  return body.data;
}

