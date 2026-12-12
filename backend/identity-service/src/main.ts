import "dotenv/config";
import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app
    .getHttpAdapter()
    .get("/health", (_req, res) =>
      res.json({ status: "ok", service: "identity-service" }),
    );
  const port = Number(process.env.PORT ?? 4101);
  await app.listen(port, "0.0.0.0");
  console.log(`UniReserve identity service listening on ${port}`);
}

void bootstrap();
