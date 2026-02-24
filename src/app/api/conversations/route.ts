import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const start = Date.now();
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userId = session.user.id;

  const conversations = await prisma.conversation.findMany({
    where: {
      OR: [{ initiatorId: userId }, { participantId: userId }],
      isActive: true,
    },
    select: {
      id: true,
      initiatorId: true,
      participantId: true,
      createdAt: true,
      initiator: { select: { id: true, alias: true } },
      participant: { select: { id: true, alias: true } },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { id: true, content: true, createdAt: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50, // pagination cap
  });

  const elapsed = Date.now() - start;
  if (elapsed > 500) {
    console.warn(`[SLOW API] /conversations took ${elapsed}ms`);
  }
  return NextResponse.json(conversations, {
    headers: {
      "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
    },
  });
}
