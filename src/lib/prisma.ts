import { PrismaClient } from "@prisma/client";

// Global singleton — prevents multiple PrismaClient instances during dev hot-reloads
// which would exhaust PgBouncer's connection pool. In production each lambda keeps
// one shared instance for the lifetime of the invocation.
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
