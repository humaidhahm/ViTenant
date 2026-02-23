/**
 * One-time script: creates the Feedback table in production DB.
 * Run with: node scripts/create-feedback-table.js
 */
const { PrismaClient } = require("@prisma/client");
const fs = require("fs");
const path = require("path");

// Load .env.local if present
const envFile = path.join(__dirname, "..", ".env.local");
if (fs.existsSync(envFile)) {
  const lines = fs.readFileSync(envFile, "utf8").split("\n");
  for (const line of lines) {
    const match = line.match(/^([A-Z_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (match) process.env[match[1]] = match[2];
  }
}

const prisma = new PrismaClient();

async function main() {
  console.log("Creating Feedback table...");
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Feedback" (
      "id"          TEXT NOT NULL,
      "type"        TEXT NOT NULL,
      "title"       TEXT NOT NULL,
      "description" TEXT NOT NULL,
      "email"       TEXT,
      "alias"       TEXT,
      "resolved"    BOOLEAN NOT NULL DEFAULT false,
      "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Feedback_pkey" PRIMARY KEY ("id")
    );
  `);
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS "Feedback_resolved_createdAt_idx"
    ON "Feedback" ("resolved", "createdAt" DESC);
  `);
  console.log("✅ Feedback table created (or already exists).");
  await prisma.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
