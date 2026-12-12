import {
  ConflictException,
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { InjectRepository } from "@nestjs/typeorm";
import { compare, hash } from "bcryptjs";
import { Repository } from "typeorm";
import type { LoginDto, RegisterDto } from "./auth.dto";
import { UserEntity } from "./user.entity";

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
    private readonly jwt: JwtService,
  ) {}

  async onModuleInit() {
    const email = (process.env.DEMO_USER_EMAIL ?? "student@ubbcluj.ro")
      .trim()
      .toLowerCase();
    if (await this.users.findOneBy({ email })) return;

    const user = this.users.create({
      email,
      name: "Alex Student",
      passwordHash: await hash(process.env.DEMO_USER_PASSWORD ?? "demo123", 10),
      role: "student",
    });
    await this.users.save(user);
  }

  async register(input: RegisterDto) {
    const email = input.email.trim().toLowerCase();
    if (await this.users.findOneBy({ email })) {
      throw new ConflictException("An account already exists for this email.");
    }

    const user = this.users.create({
      name: input.name.trim(),
      email,
      passwordHash: await hash(input.password, 10),
      role: "student",
    });
    await this.users.save(user);
    return this.createSession(user);
  }

  async login(input: LoginDto) {
    const user = await this.users
      .createQueryBuilder("user")
      .addSelect("user.passwordHash")
      .where("user.email = :email", {
        email: input.email.trim().toLowerCase(),
      })
      .getOne();
    if (!user || !(await compare(input.password, user.passwordHash))) {
      throw new UnauthorizedException("Email or password is incorrect.");
    }
    return this.createSession(user);
  }

  private async createSession(user: UserEntity) {
    const publicUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
    const token = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
    return { user: publicUser, token };
  }
}
