/**
 * ViTenant — Database Backup Script
 * Run with: node backup-db.js
 * Exports all tables to a timestamped JSON file in ./backups/
 */

const { PrismaClient } = require("@prisma/client");
const fs = require("fs");
const path = require("path");

// Load .env.local manually
const envFile = path.join(__dirname, ".env.local");
if (fs.existsSync(envFile)) {
  const lines = fs.readFileSync(envFile, "utf8").split("\n");
  for (const line of lines) {
    const match = line.match(/^([A-Z_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (match) process.env[match[1]] = match[2];
  }
}

const prisma = new PrismaClient();

async function backup() {
  console.log("\n📦  ViTenant Database Backup");
  console.log("─".repeat(40));

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const backupDir = path.join(__dirname, "backups");
  if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir);
  const outputFile = path.join(backupDir, `vitenant_backup_${timestamp}.json`);

  try {
    console.log("⏳  Fetching data from all tables...\n");

    const [
      users,
      listings,
      joinRequests,
      conversations,
      messages,
      reports,
      blocks,
      auditLogs,
    ] = await Promise.all([
      prisma.user.findMany(),
      prisma.listing.findMany(),
      prisma.joinRequest.findMany(),
      prisma.conversation.findMany(),
      prisma.message.findMany(),
      prisma.report.findMany(),
      prisma.block.findMany(),
      prisma.auditLog.findMany(),
    ]);

    const data = {
      exportedAt: new Date().toISOString(),
      counts: {
        users: users.length,
        listings: listings.length,
        joinRequests: joinRequests.length,
        conversations: conversations.length,
        messages: messages.length,
        reports: reports.length,
        blocks: blocks.length,
        auditLogs: auditLogs.length,
      },
      tables: {
        users,
        listings,
        joinRequests,
        conversations,
        messages,
        reports,
        blocks,
        auditLogs,
      },
    };

    fs.writeFileSync(outputFile, JSON.stringify(data, null, 2), "utf8");

    const sizeKB = (fs.statSync(outputFile).size / 1024).toFixed(1);

    console.log("Table              Rows");
    console.log("─".repeat(30));
    for (const [table, count] of Object.entries(data.counts)) {
      console.log(`  ${table.padEnd(20)} ${count}`);
    }
    console.log("─".repeat(30));
    console.log(`\n✅  Backup complete! (${sizeKB} KB)`);
    console.log(`   Saved to: ${outputFile}`);
    console.log("\n💡  Tip: Copy this file to Google Drive or a USB for safekeeping.\n");
  } catch (err) {
    console.error("\n❌  Backup failed:", err.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

backup();
