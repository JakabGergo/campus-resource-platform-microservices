import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { Kafka, type Producer } from "kafkajs";
import { BookingEntity } from "./booking.entity";

const BOOKING_EVENTS_TOPIC =
  process.env.KAFKA_TOPIC ?? "unireserve.booking-events";

export type BookingEventType =
  "booking.created" | "booking.updated" | "booking.cancelled";

@Injectable()
export class BookingEventStreamPublisher
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(BookingEventStreamPublisher.name);
  private producer?: Producer;

  async onModuleInit() {
    const brokers = process.env.KAFKA_BROKERS?.split(",")
      .map((broker) => broker.trim())
      .filter(Boolean);
    if (!brokers?.length) {
      throw new Error("KAFKA_BROKERS must be configured.");
    }

    const kafka = new Kafka({
      clientId: "unireserve-bookings",
      brokers,
    });
    this.producer = kafka.producer();
    await this.producer.connect();
    this.logger.log(
      `Connected to Kafka; publishing to ${BOOKING_EVENTS_TOPIC}.`,
    );
  }

  async publish(eventType: BookingEventType, booking: BookingEntity) {
    if (!this.producer) {
      throw new Error("Kafka producer is not initialized.");
    }

    const event = {
      eventId: randomUUID(),
      eventType,
      schemaVersion: 1,
      occurredAt: new Date().toISOString(),
      bookingId: booking.id,
      userId: booking.userId,
      resourceId: booking.resourceId,
      booking: {
        id: booking.id,
        resourceId: booking.resourceId,
        resourceName: booking.resourceName,
        userId: booking.userId,
        userName: booking.userName,
        date: booking.date,
        startTime: booking.startTime,
        endTime: booking.endTime,
        purpose: booking.purpose,
        status: booking.status,
      },
    };

    await this.producer.send({
      topic: BOOKING_EVENTS_TOPIC,
      acks: -1,
      messages: [
        {
          key: booking.id,
          value: JSON.stringify(event),
          headers: {
            eventType,
            schemaVersion: "1",
          },
        },
      ],
    });
  }

  async onModuleDestroy() {
    await this.producer?.disconnect();
  }
}
