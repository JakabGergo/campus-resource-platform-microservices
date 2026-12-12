import type { AppNotification, Booking, Resource, User } from "../types";
import { clearSession, getSession } from "../auth";
import { emitPlatformEvent } from "../events";
const base = import.meta.env?.VITE_API_BASE_URL ?? "/api";
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getSession()?.token;
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });
  if (
    response.status === 401 &&
    token &&
    path !== "/auth/login" &&
    path !== "/auth/register"
  ) {
    clearSession();
    emitPlatformEvent("auth:changed", { user: null });
  }
  if (!response.ok)
    throw new Error(
      (await response.json().catch(() => null))?.message ??
        `Request failed (${response.status})`,
    );
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
export const api = {
  resources: () => request<Resource[]>("/resources"),
  bookings: () => request<Booking[]>("/bookings"),
  createBooking: (
    booking: Pick<
      Booking,
      "resourceId" | "date" | "startTime" | "endTime" | "purpose"
    >,
  ) =>
    request<Booking>("/bookings", {
      method: "POST",
      body: JSON.stringify(booking),
    }),
  updateBooking: (
    id: string,
    patch: Partial<Pick<Booking, "date" | "startTime" | "endTime" | "purpose">>,
  ) =>
    request<Booking>(`/bookings/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  cancelBooking: (id: string) =>
    request<void>(`/bookings/${id}`, { method: "DELETE" }),
  notifications: () => request<AppNotification[]>("/notifications"),
  login: (email: string, password: string) =>
    request<{ user: User; token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (name: string, email: string, password: string) =>
    request<{ user: User; token: string }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    }),
};
