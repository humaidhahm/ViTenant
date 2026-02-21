const { PrismaClient } = require("@prisma/client");
const fs = require("fs");
const path = require("path");

const envFile = path.join(__dirname, ".env.local");
if (fs.existsSync(envFile)) {
  const lines = fs.readFileSync(envFile, "utf8").split("\n");
  for (const line of lines) {
    const match = line.match(/^([A-Z_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (match) process.env[match[1]] = match[2];
  }
}

const prisma = new PrismaClient();

async function clear() {
  console.log("\n🗑️  Clearing all ViTenant tables...\n");
  await prisma.$executeRawUnsafe(
    `TRUNCATE "Message", "Conversation", "JoinRequest", "Listing", "Block", "Report", "AuditLog", "OtpToken", "JoinRequestRateLimit", "Session", "Account", "VerificationToken", "User" CASCADE`
  );
  console.log("✅  All tables cleared. Database is empty and ready for dry run.\n");
  await prisma.$disconnect();
}

clear().catch(async (e) => {
  console.error("❌  Error:", e.message);
  await prisma.$disconnect();
  process.exit(1);
});
