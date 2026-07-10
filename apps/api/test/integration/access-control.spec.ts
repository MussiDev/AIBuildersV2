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

/**
 * Backend-enforced access control (FR-027 / NFR-003) and the read-only rule
 * for derived movements (FR-006 / T026).
 */
describe("US1 access control & derived read-only", () => {
  let ctx: TestContext;
  let alice: RegisteredUser;
  let bob: RegisteredUser;

  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx.app.close();
  });
  beforeEach(async () => {
    await resetDb(ctx.prisma);
    alice = await registerUser(ctx.app, "ARS");
    bob = await registerUser(ctx.app, "ARS");
  });

  const server = () => ctx.app.getHttpServer();

  it("rejects requests without a token (401)", async () => {
    await request(server()).get("/api/v1/movements").expect(401);
    await request(server()).get("/api/v1/users/me").expect(401);
  });

  it("hides another user's movement as 404, not 403 (no existence leak)", async () => {
    const cats = await request(server())
      .get("/api/v1/categories")
      .set(...auth(alice.accessToken));
    const created = await request(server())
      .post("/api/v1/movements")
      .set(...auth(alice.accessToken))
      .send({ type: "INCOME", amount: "10.00", date: "2026-07-01", categoryId: cats.body[0].id })
      .expect(201);

    // Bob tries to reach Alice's movement.
    await request(server())
      .patch(`/api/v1/movements/${created.body.id}`)
      .set(...auth(bob.accessToken))
      .send({ amount: "20.00" })
      .expect(404);
    await request(server())
      .delete(`/api/v1/movements/${created.body.id}`)
      .set(...auth(bob.accessToken))
      .expect(404);
  });

  it("forbids editing/deleting a DERIVED movement from personal finances (403, FR-006)", async () => {
    // Build the minimal chain to create a DERIVED movement directly.
    const category = await ctx.prisma.category.findFirstOrThrow({
      where: { userId: alice.userId },
    });
    const group = await ctx.prisma.group.create({
      data: { name: "Viaje", currencyCode: "ARS", createdById: alice.userId },
    });
    const member = await ctx.prisma.groupMember.create({
      data: { groupId: group.id, userId: alice.userId },
    });
    const expense = await ctx.prisma.sharedExpense.create({
      data: {
        groupId: group.id,
        authorId: member.id,
        payerId: member.id,
        amount: "500.00",
        currencyCode: "ARS",
        date: new Date("2026-07-01"),
        categoryId: category.id,
      },
    });
    const derived = await ctx.prisma.movement.create({
      data: {
        userId: alice.userId,
        type: "EXPENSE",
        amount: "500.00",
        currencyCode: "ARS",
        date: new Date("2026-07-01"),
        categoryId: category.id,
        origin: "DERIVED",
        sharedExpenseId: expense.id,
      },
    });

    const patch = await request(server())
      .patch(`/api/v1/movements/${derived.id}`)
      .set(...auth(alice.accessToken))
      .send({ amount: "300.00" })
      .expect(403);
    expect(patch.body.error.code).toBe("FORBIDDEN");

    await request(server())
      .delete(`/api/v1/movements/${derived.id}`)
      .set(...auth(alice.accessToken))
      .expect(403);
  });
});
