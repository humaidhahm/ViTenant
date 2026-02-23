const { PrismaClient } = require("@prisma/client");
const path = require("path");
const fs = require("fs");

const envFile = path.join(__dirname, ".env.local");
if (fs.existsSync(envFile)) {
  const lines = fs.readFileSync(envFile, "utf8").split("\n");
  for (const line of lines) {
    const match = line.match(/^([A-Z_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (match) process.env[match[1]] = match[2];
  }
}

const p = new PrismaClient();
async function run() {
  try {
    const count = await p.feedback.count();
    console.log("Feedback rows:", count);
    const all = await p.feedback.findMany({ take: 5, orderBy: { createdAt: "desc" } });
    console.log("Latest entries:", JSON.stringify(all, null, 2));
  } catch (e) {
    console.error("ERROR:", e.message);
  } finally {
    await p.$disconnect();
  }
}
run();
