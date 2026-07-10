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

describe("Default currency change (/users/me/currency) — FR-004b", () => {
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

  it("reports canChangeCurrency=true for a fresh account", async () => {
    const res = await request(server())
      .get("/api/v1/users/me")
      .set(...auth(user.accessToken))
      .expect(200);
    expect(res.body.defaultCurrency).toBe("ARS");
    expect(res.body.canChangeCurrency).toBe(true);
  });

  it("changes the currency when there is no financial data", async () => {
    const res = await request(server())
      .patch("/api/v1/users/me/currency")
      .set(...auth(user.accessToken))
      .send({ defaultCurrency: "USD" })
      .expect(200);
    expect(res.body.defaultCurrency).toBe("USD");
  });

  it("rejects the change with 409 CURRENCY_LOCKED once a movement exists", async () => {
    const cats = await request(server())
      .get("/api/v1/categories")
      .set(...auth(user.accessToken));
    await request(server())
      .post("/api/v1/movements")
      .set(...auth(user.accessToken))
      .send({ type: "INCOME", amount: "10.00", date: "2026-07-01", categoryId: cats.body[0].id })
      .expect(201);

    const res = await request(server())
      .patch("/api/v1/users/me/currency")
      .set(...auth(user.accessToken))
      .send({ defaultCurrency: "USD" })
      .expect(409);
    expect(res.body.error.code).toBe("CURRENCY_LOCKED");
  });
});
