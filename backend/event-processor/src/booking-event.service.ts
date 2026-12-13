import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { BookingEventEntity } from "./booking-event.entity";

export interface AuthClaims {
  sub: string;
  role: string;
}

@Injectable()
export class BookingEventService {
  constructor(
    @InjectRepository(BookingEventEntity)
    private readonly events: Repository<BookingEventEntity>,
  ) {}

  async record(event: Omit<BookingEventEntity, "recordedAt">) {
    await this.events
      .createQueryBuilder()
      .insert()
      .values(event)
      .orIgnore()
      .execute();
  }

  list(user: AuthClaims) {
    return this.events.find({
      where: user.role === "admin" ? {} : { userId: user.sub },
      order: { occurredAt: "DESC" },
      take: 100,
    });
  }
}
