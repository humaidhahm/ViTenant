import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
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

  return NextResponse.json(conversations);
}
