import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { Kafka, type Consumer } from "kafkajs";
import { BookingInsightsInvoker } from "./booking-insights.invoker";
import type { BookingSnapshot } from "./booking-event.entity";
import { BookingEventService } from "./booking-event.service";

const BOOKING_EVENTS_TOPIC =
  process.env.KAFKA_TOPIC ?? "unireserve.booking-events";

type BookingEventType =
  "booking.created" | "booking.updated" | "booking.cancelled";

export interface BookingEvent {
  eventId: string;
  eventType: BookingEventType;
  schemaVersion: 1;
  occurredAt: string;
  bookingId: string;
  userId: string;
  resourceId: string;
  booking: BookingSnapshot;
}

function isBookingSnapshot(value: unknown): value is BookingSnapshot {
  if (!value || typeof value !== "object") return false;
  const booking = value as Partial<BookingSnapshot>;
  return (
    typeof booking.id === "string" &&
    typeof booking.resourceId === "string" &&
    typeof booking.resourceName === "string" &&
    typeof booking.userId === "string" &&
    typeof booking.userName === "string" &&
    typeof booking.date === "string" &&
    typeof booking.startTime === "string" &&
    typeof booking.endTime === "string" &&
    typeof booking.purpose === "string" &&
    typeof booking.status === "string"
  );
}

function isBookingEvent(value: unknown): value is BookingEvent {
  if (!value || typeof value !== "object") return false;
  const event = value as Partial<BookingEvent>;
  return (
    typeof event.eventId === "string" &&
    (event.eventType === "booking.created" ||
      event.eventType === "booking.updated" ||
      event.eventType === "booking.cancelled") &&
    event.schemaVersion === 1 &&
    typeof event.occurredAt === "string" &&
    !Number.isNaN(Date.parse(event.occurredAt)) &&
    typeof event.bookingId === "string" &&
    typeof event.userId === "string" &&
    typeof event.resourceId === "string" &&
    isBookingSnapshot(event.booking)
  );
}

@Injectable()
export class BookingEventConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BookingEventConsumer.name);
  private consumer?: Consumer;
  private stopping = false;

  constructor(
    private readonly events: BookingEventService,
    private readonly insights: BookingInsightsInvoker,
  ) {}

  async onModuleInit() {
    const brokers = process.env.KAFKA_BROKERS?.split(",")
      .map((broker) => broker.trim())
      .filter(Boolean);
    if (!brokers?.length) {
      throw new Error("KAFKA_BROKERS must be configured.");
    }

    const kafka = new Kafka({
      clientId: "unireserve-event-processor",
      brokers,
    });
    this.consumer = kafka.consumer({
      groupId: "unireserve-booking-event-projector",
    });
    this.consumer.on(this.consumer.events.CRASH, ({ payload }) => {
      this.logger.error("Kafka consumer crashed.", payload.error.stack);
    });
    await this.consumer.connect();
    await this.consumer.subscribe({
      topic: BOOKING_EVENTS_TOPIC,
      fromBeginning: true,
    });
    this.runConsumer();
    this.logger.log(
      `Consuming ${BOOKING_EVENTS_TOPIC} with group unireserve-booking-event-projector.`,
    );
  }

  private runConsumer() {
    if (!this.consumer || this.stopping) return;
    void this.consumer
      .run({
        eachMessage: async ({ message }) => {
          if (!message.value) {
            this.logger.error("Skipping Kafka event with an empty value.");
            return;
          }

          let parsed: unknown;
          try {
            parsed = JSON.parse(message.value.toString());
          } catch (error) {
            this.logger.error(
              "Skipping malformed Kafka booking event.",
              error instanceof Error ? error.stack : String(error),
            );
            return;
          }
          if (!isBookingEvent(parsed)) {
            this.logger.error(
              "Skipping Kafka event with an unsupported schema.",
            );
            return;
          }

          const bookingInsights = await this.insights.invoke(parsed);
          await this.events.record({
            ...parsed,
            occurredAt: new Date(parsed.occurredAt),
            insights: bookingInsights,
          });
        },
      })
      .catch((error: unknown) => {
        if (this.stopping) return;
        this.logger.error(
          "Kafka event processing stopped; retrying in five seconds.",
          error instanceof Error ? error.stack : String(error),
        );
        const retry = setTimeout(() => this.runConsumer(), 5000);
        retry.unref();
      });
  }

  async onModuleDestroy() {
    this.stopping = true;
    await this.consumer?.disconnect();
  }
}
