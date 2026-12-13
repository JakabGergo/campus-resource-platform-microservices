import { Column, Entity, Index, PrimaryColumn } from "typeorm";

export interface BookingSnapshot {
  id: string;
  resourceId: string;
  resourceName: string;
  userId: string;
  userName: string;
  date: string;
  startTime: string;
  endTime: string;
  purpose: string;
  status: string;
}

export interface BookingInsights {
  eventId: string;
  durationMinutes: number;
  daysUntilBooking: number;
  timeBand: "morning" | "afternoon" | "evening";
}

@Entity({ name: "booking_events" })
@Index(["userId", "occurredAt"])
export class BookingEventEntity {
  @PrimaryColumn()
  eventId!: string;

  @Column()
  eventType!: string;

  @Column()
  bookingId!: string;

  @Column()
  userId!: string;

  @Column()
  resourceId!: string;

  @Column({ type: "integer" })
  schemaVersion!: number;

  @Column({ type: "timestamptz" })
  occurredAt!: Date;

  @Column({ type: "jsonb" })
  booking!: BookingSnapshot;

  @Column({ type: "jsonb", nullable: true })
  insights!: BookingInsights | null;

  @Column({ type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
  recordedAt!: Date;
}
