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

describe("Movements contract (/movements) — FR-005/006/007/028/029/030/031", () => {
  let ctx: TestContext;
  let user: RegisteredUser;
  let categoryId: string;

  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx.app.close();
  });
  beforeEach(async () => {
    await resetDb(ctx.prisma);
    user = await registerUser(ctx.app);
    const cats = await request(ctx.app.getHttpServer())
      .get("/api/v1/categories")
      .set(...auth(user.accessToken));
    categoryId = cats.body[0].id;
  });

  const server = () => ctx.app.getHttpServer();
  const post = (body: Record<string, unknown>) =>
    request(server()).post("/api/v1/movements").set(...auth(user.accessToken)).send(body);

  it("creates income and expense with amount, date, category, note (FR-005/007)", async () => {
    const res = await post({
      type: "EXPENSE",
      amount: "250.50",
      date: "2026-07-01",
      categoryId,
      note: "Compra",
    }).expect(201);
    expect(res.body.amount).toBe("250.5");
    expect(res.body.origin).toBe("MANUAL");
    expect(res.body.currencyCode).toBe("ARS");
  });

  it("rejects amount <= 0 (FR-028)", async () => {
    const res = await post({ type: "EXPENSE", amount: "0", date: "2026-07-01", categoryId }).expect(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects amount with more than 2 decimals (FR-030)", async () => {
    await post({ type: "EXPENSE", amount: "10.999", date: "2026-07-01", categoryId }).expect(400);
  });

  it("rejects a missing required field (FR-029)", async () => {
    await post({ type: "EXPENSE", amount: "10.00", categoryId }).expect(400);
  });

  it("edits and deletes a manual movement (FR-006)", async () => {
    const created = await post({
      type: "EXPENSE",
      amount: "500.00",
      date: "2026-07-01",
      categoryId,
    }).expect(201);

    const edited = await request(server())
      .patch(`/api/v1/movements/${created.body.id}`)
      .set(...auth(user.accessToken))
      .send({ amount: "800.00" })
      .expect(200);
    expect(edited.body.amount).toBe("800");

    await request(server())
      .delete(`/api/v1/movements/${created.body.id}`)
      .set(...auth(user.accessToken))
      .expect(204);
  });

  it("paginates at most 50 items, date DESC (FR-031)", async () => {
    for (const day of ["2026-07-01", "2026-07-03", "2026-07-02"]) {
      await post({ type: "INCOME", amount: "100.00", date: day, categoryId }).expect(201);
    }
    const res = await request(server())
      .get("/api/v1/movements?page=1&pageSize=50")
      .set(...auth(user.accessToken))
      .expect(200);
    expect(res.body.total).toBe(3);
    expect(res.body.items[0].date.startsWith("2026-07-03")).toBe(true);
  });

  it("returns the personal balance = income - expense (FR-008)", async () => {
    await post({ type: "INCOME", amount: "1000.00", date: "2026-07-01", categoryId }).expect(201);
    await post({ type: "EXPENSE", amount: "250.50", date: "2026-07-02", categoryId }).expect(201);
    const res = await request(server())
      .get("/api/v1/movements/balance")
      .set(...auth(user.accessToken))
      .expect(200);
    expect(res.body.balance).toBe("749.50");
    expect(res.body.currencyCode).toBe("ARS");
  });
});
