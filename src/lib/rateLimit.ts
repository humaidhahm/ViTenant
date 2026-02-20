import { prisma } from "@/lib/prisma";

const MAX_JOIN_REQUESTS_PER_DAY = 5;

export async function checkJoinRequestRateLimit(userId: string): Promise<boolean> {
  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const record = await prisma.joinRequestRateLimit.findUnique({
    where: { userId_date: { userId, date: today } },
  });
  if (!record) return true; // No record yet, allowed
  return record.count < MAX_JOIN_REQUESTS_PER_DAY;
}

export async function incrementJoinRequestCount(userId: string): Promise<void> {
  const today = new Date().toISOString().slice(0, 10);
  await prisma.joinRequestRateLimit.upsert({
    where: { userId_date: { userId, date: today } },
    update: { count: { increment: 1 } },
    create: { userId, date: today, count: 1 },
  });
}
