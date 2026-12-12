import "dotenv/config";
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { json, type NextFunction, type Request, type Response } from "express";
import { AppModule } from "./app.module";
import { NotificationGateway } from "./notification.gateway";
import { RedisIoAdapter } from "./redis-io.adapter";

const port = Number(process.env.PORT ?? 4000);
const jwtSecret = process.env.JWT_SECRET;
const internalApiKey = process.env.INTERNAL_API_KEY;
if (!jwtSecret || !internalApiKey) {
  throw new Error("JWT_SECRET and INTERNAL_API_KEY must be configured.");
}

async function bootstrap() {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    throw new Error("REDIS_URL must be configured.");
  }

  const app = await NestFactory.create(AppModule);
  const socketAdapter = new RedisIoAdapter(app);
  await socketAdapter.connectToRedis(redisUrl);
  app.useWebSocketAdapter(socketAdapter);
  app.use(json());
  const jwt = app.get(JwtService);
  const notifications = app.get(NotificationGateway);

  app.use("/api", async (req: Request, res: Response) => {
    res.setHeader("X-API-Instance", process.env.INSTANCE_ID ?? "api-gateway");
    const path = req.originalUrl.replace(/^\/api/, "");
    const publicAuthRoute =
      req.method === "POST" &&
      (path === "/auth/login" || path === "/auth/register");

    if (!publicAuthRoute) {
      const authorization = req.header("authorization") ?? "";
      if (!authorization.startsWith("Bearer ")) {
        res.status(401).json({ message: "Authentication is required." });
        return;
      }
      try {
        await jwt.verifyAsync(authorization.slice("Bearer ".length));
      } catch {
        res
          .status(401)
          .json({ message: "The access token is invalid or expired." });
        return;
      }
    }

    const section = path.split("/").filter(Boolean)[0];
    const serviceUrl =
      section === "auth"
        ? process.env.IDENTITY_SERVICE_URL
        : section === "resources"
          ? process.env.RESOURCES_SERVICE_URL
          : section === "bookings" || section === "notifications"
            ? process.env.BOOKINGS_SERVICE_URL
            : undefined;
    if (!serviceUrl) {
      res.status(404).json({ message: "API route not found." });
      return;
    }

    try {
      const upstream = await fetch(new URL(path, serviceUrl), {
        method: req.method,
        headers: {
          ...(req.header("authorization")
            ? { authorization: req.header("authorization")! }
            : {}),
          ...(req.header("content-type")
            ? { "content-type": req.header("content-type")! }
            : {}),
        },
        ...(req.method === "GET" || req.method === "HEAD"
          ? {}
          : { body: JSON.stringify(req.body ?? {}) }),
      });
      const responseBody = await upstream.text();
      res.status(upstream.status);
      const contentType = upstream.headers.get("content-type");
      if (contentType) res.type(contentType);
      if (responseBody) res.send(responseBody);
      else res.end();
    } catch (error) {
      console.error("API upstream request failed:", error);
      res
        .status(503)
        .json({ message: "The requested service is unavailable." });
    }
  });

  app.use(
    "/internal/notifications",
    (req: Request, res: Response, next: NextFunction) => {
      if (req.method !== "POST") {
        next();
        return;
      }
      if (req.header("x-internal-api-key") !== internalApiKey) {
        res.status(401).json({ message: "Invalid internal API key." });
        return;
      }
      const body = req.body as Record<string, unknown>;
      if (typeof body.userId !== "string") {
        res.status(400).json({ message: "Notification userId is required." });
        return;
      }
      notifications.publish({ ...body, userId: body.userId });
      res.status(204).end();
    },
  );

  await app.listen(port, "0.0.0.0");
  console.log(`UniReserve API gateway listening on ${port}`);
}

void bootstrap();
