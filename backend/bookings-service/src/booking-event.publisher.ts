import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import {
  connect,
  type AmqpConnectionManager,
  type Channel,
  type ChannelWrapper,
} from "amqp-connection-manager";
import type { NotificationEntity } from "./notification.entity";

const BOOKING_EVENTS_EXCHANGE = "unireserve.events";

@Injectable()
export class BookingEventPublisher implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BookingEventPublisher.name);
  private connection?: AmqpConnectionManager;
  private channel?: ChannelWrapper;

  async onModuleInit() {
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
      name: "booking-event-publisher",
      setup: (channel: Channel) =>
        channel.assertExchange(BOOKING_EVENTS_EXCHANGE, "topic", {
          durable: true,
        }),
    });
    this.channel.on("error", (error) => {
      this.logger.error("RabbitMQ publisher channel error.", error.stack);
    });
    await this.channel.waitForConnect();
  }

  async publishNotification(notification: NotificationEntity) {
    if (!this.channel) {
      throw new Error("RabbitMQ publisher is not initialized.");
    }

    await this.channel.publish(
      BOOKING_EVENTS_EXCHANGE,
      "booking.notification",
      Buffer.from(JSON.stringify(notification)),
      {
        contentType: "application/json",
        persistent: true,
        type: "booking.notification",
        timeout: 5000,
      },
    );
  }

  async onModuleDestroy() {
    await this.channel?.close();
    await this.connection?.close();
  }
}
