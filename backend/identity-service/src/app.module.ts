import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { UserEntity } from "./user.entity";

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
    TypeOrmModule.forFeature([UserEntity]),
    JwtModule.register({
      secret: jwtSecret,
      signOptions: { expiresIn: "1h" },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AppModule {}
