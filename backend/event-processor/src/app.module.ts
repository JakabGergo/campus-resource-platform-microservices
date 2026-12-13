import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { TypeOrmModule } from "@nestjs/typeorm";
import { BookingEventConsumer } from "./booking-event.consumer";
import { BookingEventController } from "./booking-event.controller";
import { BookingEventEntity } from "./booking-event.entity";
import { BookingInsightsInvoker } from "./booking-insights.invoker";
import { BookingEventService } from "./booking-event.service";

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
    TypeOrmModule.forFeature([BookingEventEntity]),
    JwtModule.register({ secret: jwtSecret }),
  ],
  controllers: [BookingEventController],
  providers: [
    BookingEventService,
    BookingEventConsumer,
    BookingInsightsInvoker,
  ],
})
export class AppModule {}
