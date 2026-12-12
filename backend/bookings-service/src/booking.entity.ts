import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity({ name: "bookings" })
export class BookingEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column()
  resourceId!: string;

  @Column()
  resourceName!: string;

  @Column()
  userId!: string;

  @Column()
  userName!: string;

  @Column({ type: "date" })
  date!: string;

  @Column({ type: "varchar", length: 5 })
  startTime!: string;

  @Column({ type: "varchar", length: 5 })
  endTime!: string;

  @Column({ type: "text" })
  purpose!: string;

  @Column({ default: "Confirmed" })
  status!: string;
}
