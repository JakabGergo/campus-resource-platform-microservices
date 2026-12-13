import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { GatewayController } from "./gateway.controller";
import { NotificationGateway } from "./notification.gateway";
import { RabbitMqNotificationConsumer } from "./rabbitmq-notification.consumer";

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error("JWT_SECRET must be configured.");
}

@Module({
  imports: [JwtModule.register({ secret: jwtSecret })],
  controllers: [GatewayController],
  providers: [NotificationGateway, RabbitMqNotificationConsumer],
})
export class AppModule {}
