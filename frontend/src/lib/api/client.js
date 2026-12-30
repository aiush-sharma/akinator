import { ApiError } from "./types";

export { ApiError } from "./types";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

function buildUrl(path) {
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  // When VITE_API_URL is unset, use same-origin /api/* so the Vite proxy forwards to BACKEND_URL.
  return `${API_BASE}${normalized}`;
}

async function parseResponseBody(response) {
  if (response.status === 204) return undefined;
  const text = await response.text();
  if (!text) return undefined;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function extractErrorMessage(body, fallback) {
  if (body && typeof body === "object" && "error" in body) {
    const value = body.error;
    if (typeof value === "string" && value.trim()) return value;
  }
  if (typeof body === "string" && body.trim()) return body;
  return fallback;
}

export async function apiFetch(path, options = {}) {
  const { method = "GET", body, token, headers, timeoutMs = 15000, signal } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", onAbort, { once: true });
  }

  try {
    const response = await fetch(buildUrl(path), {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      cache: "no-store",
    });

    const data = await parseResponseBody(response);

    if (!response.ok) {
      const fallback =
        response.status === 429
          ? "Too many requests. Please wait a moment and try again."
          : `Request failed (${response.status})`;
      throw new ApiError(response.status, extractErrorMessage(data, fallback), data);
    }

    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError(0, "The request took too long. Please try again.");
    }
    throw new ApiError(0, "Network error. Please check your connection and try again.");
  } finally {
    clearTimeout(timeout);
    if (signal) signal.removeEventListener("abort", onAbort);
  }
}

export function getApiErrorMessage(error, fallback) {
  if (error instanceof ApiError) return error.message || fallback;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
