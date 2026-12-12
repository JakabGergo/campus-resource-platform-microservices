import "dotenv/config";
import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import type { NextFunction, Request, Response } from "express";
import { AppModule } from "./app.module";

interface AuthClaims {
  sub: string;
  email: string;
  role: string;
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  const jwt = app.get(JwtService);
  app.use(
    "/resources",
    async (req: Request, res: Response, next: NextFunction) => {
      const token = req.header("authorization")?.replace(/^Bearer /, "");
      if (!token) {
        res.status(401).json({ message: "Authentication is required." });
        return;
      }
      try {
        await jwt.verifyAsync<AuthClaims>(token);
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
      res.json({ status: "ok", service: "resources-service" }),
    );
  const port = Number(process.env.PORT ?? 4102);
  await app.listen(port, "0.0.0.0");
  console.log(`UniReserve resources service listening on ${port}`);
}

void bootstrap();
