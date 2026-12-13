const millisecondsPerDay = 24 * 60 * 60 * 1000;

function isBookingEvent(event) {
  const booking = event?.booking;
  return (
    typeof event?.eventId === "string" &&
    typeof event?.eventType === "string" &&
    typeof event?.occurredAt === "string" &&
    typeof booking?.date === "string" &&
    typeof booking?.startTime === "string" &&
    typeof booking?.endTime === "string" &&
    /^\d{2}:\d{2}$/.test(booking.startTime) &&
    /^\d{2}:\d{2}$/.test(booking.endTime)
  );
}

export async function handler(event) {
  if (event?.healthcheck === true) {
    return { status: "ok" };
  }
  if (!isBookingEvent(event)) {
    throw new TypeError("Expected a valid booking lifecycle event.");
  }

  const [startHour, startMinute] = event.booking.startTime
    .split(":")
    .map(Number);
  const [endHour, endMinute] = event.booking.endTime.split(":").map(Number);
  const bookingDate = new Date(`${event.booking.date}T00:00:00.000Z`);
  const eventDate = new Date(event.occurredAt);
  if (
    Number.isNaN(bookingDate.getTime()) ||
    Number.isNaN(eventDate.getTime()) ||
    startHour > 23 ||
    endHour > 23 ||
    startMinute > 59 ||
    endMinute > 59
  ) {
    throw new TypeError("Booking event contains an invalid date or time.");
  }

  const durationMinutes =
    endHour * 60 + endMinute - (startHour * 60 + startMinute);
  if (durationMinutes <= 0) {
    throw new TypeError("Booking end time must be after its start time.");
  }

  const bookingDay = Date.UTC(
    bookingDate.getUTCFullYear(),
    bookingDate.getUTCMonth(),
    bookingDate.getUTCDate(),
  );
  const eventDay = Date.UTC(
    eventDate.getUTCFullYear(),
    eventDate.getUTCMonth(),
    eventDate.getUTCDate(),
  );
  const timeBand =
    startHour < 12 ? "morning" : startHour < 17 ? "afternoon" : "evening";

  return {
    eventId: event.eventId,
    durationMinutes,
    daysUntilBooking: Math.round((bookingDay - eventDay) / millisecondsPerDay),
    timeBand,
  };
}
