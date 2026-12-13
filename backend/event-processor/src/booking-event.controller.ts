import { Controller, Get, Req } from "@nestjs/common";
import type { Request } from "express";
import type { AuthClaims } from "./booking-event.service";
import { BookingEventService } from "./booking-event.service";

interface AuthenticatedRequest extends Request {
  user: AuthClaims;
}

@Controller("booking-events")
export class BookingEventController {
  constructor(private readonly events: BookingEventService) {}

  @Get()
  list(@Req() request: AuthenticatedRequest) {
    return this.events.list(request.user);
  }
}
