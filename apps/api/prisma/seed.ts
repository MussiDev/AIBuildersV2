import { PrismaClient } from "@prisma/client";

/**
 * Seed is intentionally minimal: predefined categories are created per-user at
 * registration (FR-011), not globally. This script exists for future
 * reference data and to satisfy `prisma db seed`.
 */
const prisma = new PrismaClient();

async function main(): Promise<void> {
  // No global seed data required for the MVP core.
  console.log("Seed complete (no global reference data for MVP).");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => void prisma.$disconnect());
