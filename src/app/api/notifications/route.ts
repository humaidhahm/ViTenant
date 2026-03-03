import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ requests: 0, messages: 0 }, { status: 200 });

  const userId = session.user.id;

  const [requests, messages] = await Promise.all([
    prisma.joinRequest.count({
      where: { receiverId: userId, status: "pending" },
    }),
    prisma.message.count({
      where: {
        isRevealed: false,
        senderId: { not: userId },
        conversation: {
          OR: [{ initiatorId: userId }, { participantId: userId }],
        },
      },
    }),
  ]);

  return NextResponse.json({ requests, messages }, {
    headers: { "Cache-Control": "private, max-age=60" },
  });
}
