import { JwtService } from "@nestjs/jwt";
import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import type { Server, Socket } from "socket.io";

@WebSocketGateway({ path: "/socket.io", cors: { origin: true } })
export class NotificationGateway implements OnGatewayConnection {
  constructor(private readonly jwt: JwtService) {}

  @WebSocketServer()
  private server!: Server;

  async handleConnection(client: Socket) {
    const token = client.handshake.auth?.token;
    if (typeof token !== "string") {
      client.disconnect(true);
      return;
    }

    try {
      const claims = await this.jwt.verifyAsync<{ sub: string }>(token);
      await client.join(`user:${claims.sub}`);
    } catch {
      client.disconnect(true);
    }
  }

  publish(notification: Record<string, unknown> & { userId: string }) {
    this.server
      .to(`user:${notification.userId}`)
      .emit("notification", notification);
  }
}
