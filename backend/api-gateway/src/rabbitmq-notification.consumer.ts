import { Injectable, Logger, OnModuleDestroy } from "@nestjs/common";
import {
  connect,
  type AmqpConnectionManager,
  type Channel,
  type ChannelWrapper,
} from "amqp-connection-manager";
import type { ConsumeMessage } from "amqplib";
import { NotificationGateway } from "./notification.gateway";

const BOOKING_EVENTS_EXCHANGE = "unireserve.events";
const NOTIFICATION_ROUTING_KEY = "booking.notification";
const NOTIFICATION_QUEUE = "unireserve.gateway.notifications";
const DEAD_LETTER_EXCHANGE = "unireserve.events.dead";
const DEAD_LETTER_QUEUE = "unireserve.gateway.notifications.dead";
const DEAD_LETTER_ROUTING_KEY = "notification.failed";

interface NotificationEvent {
  userId: string;
  [key: string]: unknown;
}

function isNotificationEvent(value: unknown): value is NotificationEvent {
  return (
    typeof value === "object" &&
    value !== null &&
    "userId" in value &&
    typeof value.userId === "string" &&
    value.userId.length > 0
  );
}

@Injectable()
export class RabbitMqNotificationConsumer implements OnModuleDestroy {
  private readonly logger = new Logger(RabbitMqNotificationConsumer.name);
  private connection?: AmqpConnectionManager;
  private channel?: ChannelWrapper;

  constructor(private readonly notifications: NotificationGateway) {}

  async start() {
    const url = process.env.RABBITMQ_URL;
    if (!url) {
      throw new Error("RABBITMQ_URL must be configured.");
    }

    this.connection = connect([url]);
    this.connection.on("disconnect", ({ err }) => {
      this.logger.error("RabbitMQ connection lost.", err.stack);
    });
    this.connection.on("connectFailed", ({ err }) => {
      this.logger.error("RabbitMQ connection failed.", err.stack);
    });
    this.channel = this.connection.createChannel({
      name: "booking-notification-consumer",
      setup: async (channel: Channel) => {
        await channel.assertExchange(BOOKING_EVENTS_EXCHANGE, "topic", {
          durable: true,
        });
        await channel.assertExchange(DEAD_LETTER_EXCHANGE, "direct", {
          durable: true,
        });
        const deadLetter = await channel.assertQueue(DEAD_LETTER_QUEUE, {
          durable: true,
        });
        await channel.bindQueue(
          deadLetter.queue,
          DEAD_LETTER_EXCHANGE,
          DEAD_LETTER_ROUTING_KEY,
        );
        const queue = await channel.assertQueue(NOTIFICATION_QUEUE, {
          durable: true,
          arguments: {
            "x-dead-letter-exchange": DEAD_LETTER_EXCHANGE,
            "x-dead-letter-routing-key": DEAD_LETTER_ROUTING_KEY,
          },
        });
        await channel.bindQueue(
          queue.queue,
          BOOKING_EVENTS_EXCHANGE,
          NOTIFICATION_ROUTING_KEY,
        );
        await channel.prefetch(10);
        await channel.consume(
          queue.queue,
          (message: ConsumeMessage | null) => {
            if (!message) return;
            try {
              const event: unknown = JSON.parse(message.content.toString());
              if (!isNotificationEvent(event)) {
                throw new Error("RabbitMQ event has no valid userId.");
              }
              this.notifications.publish(event);
              channel.ack(message);
            } catch (error) {
              this.logger.error(
                "Could not deliver RabbitMQ notification; moving it to the dead-letter queue.",
                error instanceof Error ? error.stack : String(error),
              );
              channel.nack(message, false, false);
            }
          },
          { noAck: false },
        );
      },
    });
    this.channel.on("error", (error) => {
      this.logger.error("RabbitMQ consumer channel error.", error.stack);
    });
    await this.channel.waitForConnect();
    this.logger.log("Consuming booking notifications from RabbitMQ.");
  }

  async onModuleDestroy() {
    await this.channel?.close();
    await this.connection?.close();
  }
}
