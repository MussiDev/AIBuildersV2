import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import {
  createTestApp,
  resetDb,
  registerUser,
  auth,
  type TestContext,
  type RegisteredUser,
} from "../setup/test-app";

/** V1: register -> income -> expense -> balance is correct (US1 end-to-end). */
describe("US1 integration — unified personal finances", () => {
  let ctx: TestContext;
  let user: RegisteredUser;

  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx.app.close();
  });
  beforeEach(async () => {
    await resetDb(ctx.prisma);
    user = await registerUser(ctx.app, "ARS");
  });

  const server = () => ctx.app.getHttpServer();

  it("computes the running balance after an income and an expense", async () => {
    const cats = await request(server())
      .get("/api/v1/categories")
      .set(...auth(user.accessToken));
    const categoryId = cats.body[0].id;

    await request(server())
      .post("/api/v1/movements")
      .set(...auth(user.accessToken))
      .send({ type: "INCOME", amount: "1500.00", date: "2026-07-01", categoryId })
      .expect(201);

    await request(server())
      .post("/api/v1/movements")
      .set(...auth(user.accessToken))
      .send({ type: "EXPENSE", amount: "399.99", date: "2026-07-02", categoryId })
      .expect(201);

    const balance = await request(server())
      .get("/api/v1/movements/balance")
      .set(...auth(user.accessToken))
      .expect(200);
    expect(balance.body.balance).toBe("1100.01");

    const me = await request(server())
      .get("/api/v1/users/me")
      .set(...auth(user.accessToken))
      .expect(200);
    expect(me.body.canChangeCurrency).toBe(false);
  });
});
