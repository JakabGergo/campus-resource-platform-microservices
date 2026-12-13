import assert from "node:assert/strict";
import test from "node:test";
import { handler } from "./index.mjs";

const event = {
  eventId: "event-1",
  eventType: "booking.created",
  occurredAt: "2026-12-13T10:00:00.000Z",
  booking: {
    date: "2026-12-20",
    startTime: "09:30",
    endTime: "11:00",
  },
};

test("computes booking duration, lead time, and time band", async () => {
  assert.deepEqual(await handler(event), {
    eventId: "event-1",
    durationMinutes: 90,
    daysUntilBooking: 7,
    timeBand: "morning",
  });
});

test("rejects malformed or non-positive booking times", async () => {
  await assert.rejects(handler({ ...event, booking: { startTime: "nope" } }));
  await assert.rejects(
    handler({
      ...event,
      booking: { ...event.booking, startTime: "12:00", endTime: "12:00" },
    }),
    /after its start time/,
  );
});
