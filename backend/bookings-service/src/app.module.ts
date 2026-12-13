import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { TypeOrmModule } from "@nestjs/typeorm";
import { BookingController } from "./booking.controller";
import { BookingEventPublisher } from "./booking-event.publisher";
import { BookingEventStreamPublisher } from "./booking-event-stream.publisher";
import { BookingEntity } from "./booking.entity";
import { BookingService } from "./booking.service";
import { NotificationEntity } from "./notification.entity";

const jwtSecret = process.env.JWT_SECRET;
const databaseUrl = process.env.DATABASE_URL;
if (!jwtSecret || !databaseUrl) {
  throw new Error("JWT_SECRET and DATABASE_URL must be configured.");
}

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: "postgres",
      url: databaseUrl,
      autoLoadEntities: true,
      synchronize: process.env.NODE_ENV !== "production",
    }),
    TypeOrmModule.forFeature([BookingEntity, NotificationEntity]),
    JwtModule.register({ secret: jwtSecret }),
  ],
  controllers: [BookingController],
  providers: [
    BookingService,
    BookingEventPublisher,
    BookingEventStreamPublisher,
  ],
})
export class AppModule {}
