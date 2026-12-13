import "dotenv/config";
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import type { NextFunction, Request, Response } from "express";
import { AppModule } from "./app.module";

interface AuthClaims {
  sub: string;
  role: string;
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const jwt = app.get(JwtService);
  app.use(
    "/booking-events",
    async (
      req: Request & { user?: AuthClaims },
      res: Response,
      next: NextFunction,
    ) => {
      const token = req.header("authorization")?.replace(/^Bearer /, "");
      if (!token) {
        res.status(401).json({ message: "Authentication is required." });
        return;
      }
      try {
        req.user = await jwt.verifyAsync<AuthClaims>(token);
        next();
      } catch {
        res
          .status(401)
          .json({ message: "The access token is invalid or expired." });
      }
    },
  );
  app
    .getHttpAdapter()
    .get("/health", (_req, res) =>
      res.json({ status: "ok", service: "event-processor" }),
    );
  app.enableShutdownHooks();
  const port = Number(process.env.PORT ?? 4104);
  await app.listen(port, "0.0.0.0");
  console.log(`UniReserve event processor listening on ${port}`);
}

void bootstrap();
