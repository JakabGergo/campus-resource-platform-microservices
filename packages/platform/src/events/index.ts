import type { AppNotification, Booking, User } from "../types";
export interface PlatformEvents {
  "auth:changed": { user: User | null };
  "booking:created": { booking: Booking };
  "booking:updated": { booking: Booking };
  "booking:cancelled": { bookingId: string };
  "booking:start": { resourceId: string };
  "notification:received": { notification: AppNotification };
}
export function emitPlatformEvent<K extends keyof PlatformEvents>(
  name: K,
  detail: PlatformEvents[K],
) {
  window.dispatchEvent(new CustomEvent(`unireserve:${name}`, { detail }));
}
export function onPlatformEvent<K extends keyof PlatformEvents>(
  name: K,
  listener: (detail: PlatformEvents[K]) => void,
) {
  const eventName = `unireserve:${name}`;
  const handler = (event: Event) =>
    listener((event as CustomEvent<PlatformEvents[K]>).detail);
  window.addEventListener(eventName, handler);
  return () => window.removeEventListener(eventName, handler);
}
