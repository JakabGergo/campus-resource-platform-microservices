import {
  BadGatewayException,
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import type { CreateBookingDto, UpdateBookingDto } from "./booking.dto";
import { BookingEntity } from "./booking.entity";
import { NotificationEntity } from "./notification.entity";

interface AuthClaims {
  sub: string;
  email: string;
  name: string;
  role: string;
}

interface ResourceResponse {
  id: string;
  name: string;
  status: string;
}

@Injectable()
export class BookingService {
  constructor(
    @InjectRepository(BookingEntity)
    private readonly bookings: Repository<BookingEntity>,
    @InjectRepository(NotificationEntity)
    private readonly notifications: Repository<NotificationEntity>,
  ) {}

  async list(user: AuthClaims) {
    return this.bookings.find({
      where: user.role === "admin" ? {} : { userId: user.sub },
      order: { date: "ASC", startTime: "ASC" },
    });
  }

  async create(input: CreateBookingDto, user: AuthClaims, token: string) {
    this.validateTimeRange(input.startTime, input.endTime);
    if (input.date < new Date().toISOString().slice(0, 10)) {
      throw new BadRequestException("Booking date cannot be in the past.");
    }

    const resource = await this.getResource(input.resourceId, token);
    if (resource.status !== "Available") {
      throw new BadRequestException("This resource is not available.");
    }
    const conflictingBooking = await this.bookings
      .createQueryBuilder("booking")
      .where("booking.resourceId = :resourceId", {
        resourceId: input.resourceId,
      })
      .andWhere("booking.date = :date", { date: input.date })
      .andWhere("booking.status != :cancelled", { cancelled: "Cancelled" })
      .andWhere("booking.startTime < :endTime", { endTime: input.endTime })
      .andWhere("booking.endTime > :startTime", {
        startTime: input.startTime,
      })
      .getOne();
    if (conflictingBooking) {
      throw new BadRequestException(
        "This resource is already reserved for that time.",
      );
    }

    const booking = await this.bookings.save(
      this.bookings.create({
        ...input,
        resourceName: resource.name,
        userId: user.sub,
        userName: user.name,
        status: "Confirmed",
      }),
    );
    await this.addNotification(
      user.sub,
      "Reservation confirmed",
      `${resource.name} is booked for ${input.date} from ${input.startTime} to ${input.endTime}.`,
      "success",
    );
    return booking;
  }

  async update(id: string, input: UpdateBookingDto, user: AuthClaims) {
    const booking = await this.findOwned(id, user);
    const updated = { ...booking, ...input };
    this.validateTimeRange(updated.startTime, updated.endTime);
    Object.assign(booking, input);
    const saved = await this.bookings.save(booking);
    await this.addNotification(
      user.sub,
      "Reservation updated",
      `${booking.resourceName} reservation has been changed to ${booking.date}, ${booking.startTime}–${booking.endTime}.`,
      "info",
    );
    return saved;
  }

  async cancel(id: string, user: AuthClaims) {
    const booking = await this.findOwned(id, user);
    booking.status = "Cancelled";
    await this.bookings.save(booking);
    await this.addNotification(
      user.sub,
      "Reservation cancelled",
      `${booking.resourceName} reservation for ${booking.date} was cancelled.`,
      "warning",
    );
  }

  listNotifications(user: AuthClaims) {
    return this.notifications.find({
      where: { userId: user.sub },
      order: { createdAt: "DESC" },
    });
  }

  private async findOwned(id: string, user: AuthClaims) {
    const booking = await this.bookings.findOneBy({ id });
    if (!booking) throw new NotFoundException("Reservation not found.");
    if (booking.userId !== user.sub && user.role !== "admin") {
      throw new ForbiddenException("You cannot change this reservation.");
    }
    return booking;
  }

  private async getResource(id: string, token: string) {
    const base = process.env.RESOURCES_SERVICE_URL;
    if (!base) throw new Error("RESOURCES_SERVICE_URL must be configured.");
    let response: globalThis.Response;
    try {
      response = await fetch(
        new URL(`/resources/${encodeURIComponent(id)}`, base),
        {
          headers: { authorization: `Bearer ${token}` },
        },
      );
    } catch (error) {
      console.error("Resources service request failed:", error);
      throw new BadGatewayException("The resources service is unavailable.");
    }
    if (response.status === 404)
      throw new NotFoundException("Resource not found.");
    if (!response.ok) {
      throw new BadGatewayException(
        "Could not validate the selected resource.",
      );
    }
    return (await response.json()) as ResourceResponse;
  }

  private async addNotification(
    userId: string,
    title: string,
    message: string,
    type: string,
  ) {
    const notification = await this.notifications.save(
      this.notifications.create({ userId, title, message, type, read: false }),
    );
    const gatewayUrl = process.env.API_GATEWAY_INTERNAL_URL;
    const internalApiKey = process.env.INTERNAL_API_KEY;
    if (!gatewayUrl || !internalApiKey) {
      throw new Error(
        "API_GATEWAY_INTERNAL_URL and INTERNAL_API_KEY must be configured.",
      );
    }
    try {
      const response = await fetch(gatewayUrl, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-internal-api-key": internalApiKey,
        },
        body: JSON.stringify(notification),
      });
      if (!response.ok) {
        console.error(
          `Notification websocket delivery failed (${response.status}).`,
        );
      }
    } catch (error) {
      console.error("Notification websocket delivery failed:", error);
    }
  }

  private validateTimeRange(startTime: string, endTime: string) {
    if (startTime >= endTime) {
      throw new BadRequestException("End time must be after start time.");
    }
  }
}
