import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity({ name: "notifications" })
export class NotificationEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column()
  userId!: string;

  @Column()
  title!: string;

  @Column({ type: "text" })
  message!: string;

  @Column({ type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
  createdAt!: Date;

  @Column({ default: false })
  read!: boolean;

  @Column({ default: "success" })
  type!: string;
}
