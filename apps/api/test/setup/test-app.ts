import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../../src/app.module";
import { AllExceptionsFilter } from "../../src/common/filters/all-exceptions.filter";
import { RequestIdInterceptor } from "../../src/common/interceptors/request-id.interceptor";
import { PrismaService } from "../../src/prisma/prisma.service";

export interface TestContext {
  app: INestApplication;
  prisma: PrismaService;
}

export async function createTestApp(): Promise<TestContext> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication();
  app.setGlobalPrefix("api/v1");
  app.useGlobalInterceptors(new RequestIdInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());
  await app.init();

  const prisma = app.get(PrismaService);
  return { app, prisma };
}

const TABLES = [
  "Movement",
  "SharedExpenseSplit",
  "SharedExpense",
  "Settlement",
  "Invitation",
  "GroupMember",
  "Group",
  "Category",
  "RefreshToken",
  "PasswordResetToken",
  "User",
];

export async function resetDb(prisma: PrismaService): Promise<void> {
  const list = TABLES.map((t) => `"${t}"`).join(", ");
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE;`,
  );
}

export interface RegisteredUser {
  userId: string;
  email: string;
  accessToken: string;
  refreshToken: string;
}

let counter = 0;

/** Registers a fresh user and returns its tokens. */
export async function registerUser(
  app: INestApplication,
  currency = "ARS",
): Promise<RegisteredUser> {
  counter += 1;
  const email = `user${counter}.${process.pid}@test.local`;
  const res = await request(app.getHttpServer())
    .post("/api/v1/auth/register")
    .send({ email, password: "password123", defaultCurrency: currency })
    .expect(201);
  return {
    userId: res.body.user.id,
    email,
    accessToken: res.body.accessToken,
    refreshToken: res.body.refreshToken,
  };
}

export function auth(token: string): [string, string] {
  return ["Authorization", `Bearer ${token}`];
}
