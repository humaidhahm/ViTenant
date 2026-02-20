import { PrismaClient } from "@prisma/client";

// No singleton — always create a fresh client.
// PgBouncer (Supabase transaction pooler) manages the real DB connections,
// so multiple PrismaClient instances are fine and avoids stale-connection errors.
export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
});
