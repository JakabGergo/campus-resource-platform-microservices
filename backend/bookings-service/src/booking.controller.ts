import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
} from "@nestjs/common";
import type { Request } from "express";
import { CreateBookingDto, UpdateBookingDto } from "./booking.dto";
import { BookingService } from "./booking.service";

interface AuthClaims {
  sub: string;
  email: string;
  name: string;
  role: string;
}

interface AuthenticatedRequest extends Request {
  user: AuthClaims;
  headers: Request["headers"] & { authorization?: string };
}

@Controller()
export class BookingController {
  constructor(private readonly bookings: BookingService) {}

  @Get("bookings")
  list(@Req() request: AuthenticatedRequest) {
    return this.bookings.list(request.user);
  }

  @Post("bookings")
  create(
    @Body() input: CreateBookingDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const token = request.headers.authorization?.replace(/^Bearer /, "");
    if (!token) throw new Error("Authenticated request is missing its token.");
    return this.bookings.create(input, request.user, token);
  }

  @Patch("bookings/:id")
  update(
    @Param("id") id: string,
    @Body() input: UpdateBookingDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.bookings.update(id, input, request.user);
  }

  @Delete("bookings/:id")
  @HttpCode(204)
  async cancel(@Param("id") id: string, @Req() request: AuthenticatedRequest) {
    await this.bookings.cancel(id, request.user);
  }

  @Get("notifications")
  notifications(@Req() request: AuthenticatedRequest) {
    return this.bookings.listNotifications(request.user);
  }
}
