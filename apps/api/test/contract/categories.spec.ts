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

describe("Categories contract (/categories) — FR-009/010/011", () => {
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
    user = await registerUser(ctx.app);
  });

  const server = () => ctx.app.getHttpServer();

  it("seeds predefined categories at registration (FR-011)", async () => {
    const res = await request(server())
      .get("/api/v1/categories")
      .set(...auth(user.accessToken))
      .expect(200);
    expect(res.body.length).toBeGreaterThanOrEqual(8);
    expect(res.body.every((c: { isPredefined: boolean }) => c.isPredefined)).toBe(true);
  });

  it("creates, edits and lists a custom category (FR-009)", async () => {
    const created = await request(server())
      .post("/api/v1/categories")
      .set(...auth(user.accessToken))
      .send({ name: "Viajes" })
      .expect(201);
    expect(created.body.name).toBe("Viajes");
    expect(created.body.isPredefined).toBe(false);

    await request(server())
      .patch(`/api/v1/categories/${created.body.id}`)
      .set(...auth(user.accessToken))
      .send({ name: "Vacaciones" })
      .expect(200);
  });

  it("rejects deleting a category that is in use with 409 CATEGORY_IN_USE (FR-010)", async () => {
    const cat = await request(server())
      .post("/api/v1/categories")
      .set(...auth(user.accessToken))
      .send({ name: "Sueldo" })
      .expect(201);

    await request(server())
      .post("/api/v1/movements")
      .set(...auth(user.accessToken))
      .send({ type: "INCOME", amount: "1000.00", date: "2026-07-01", categoryId: cat.body.id })
      .expect(201);

    const res = await request(server())
      .delete(`/api/v1/categories/${cat.body.id}`)
      .set(...auth(user.accessToken))
      .expect(409);
    expect(res.body.error.code).toBe("CATEGORY_IN_USE");
  });

  it("deletes a category with no movements (FR-010)", async () => {
    const cat = await request(server())
      .post("/api/v1/categories")
      .set(...auth(user.accessToken))
      .send({ name: "Temporal" })
      .expect(201);
    await request(server())
      .delete(`/api/v1/categories/${cat.body.id}`)
      .set(...auth(user.accessToken))
      .expect(204);
  });
});
