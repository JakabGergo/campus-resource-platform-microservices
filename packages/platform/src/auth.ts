import type { User } from "./types";
const KEY = "unireserve.session";
export function getSession(): { user: User; token: string } | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") as {
      user: User;
      token: string;
    } | null;
  } catch {
    return null;
  }
}
export function saveSession(session: { user: User; token: string }) {
  localStorage.setItem(KEY, JSON.stringify(session));
}
export function clearSession() {
  localStorage.removeItem(KEY);
}
