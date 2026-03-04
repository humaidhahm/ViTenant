import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pusherServer } from "@/lib/pusher";
import { createAuditLog } from "@/lib/audit";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userId = session.user.id;

  const conv = await prisma.conversation.findUnique({ where: { id } });
  if (!conv || (conv.initiatorId !== userId && conv.participantId !== userId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const messages = await prisma.message.findMany({
    where: { conversationId: id },
    select: {
      id: true,
      content: true,
      createdAt: true,
      senderId: true,
      isRevealed: true,
      sender: { select: { alias: true } },
    },
    orderBy: { createdAt: "asc" },
    take: 200, // pagination cap — keeps payload size manageable
  });

  // Mark messages from the other participant as revealed (read)
  await prisma.message.updateMany({
    where: {
      conversationId: id,
      senderId: { not: userId },
      isRevealed: false,
    },
    data: { isRevealed: true },
  });

  return NextResponse.json(messages, {
    headers: { "Cache-Control": "private, max-age=15, stale-while-revalidate=30" },
  });
}

export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userId = session.user.id;

  const conv = await prisma.conversation.findUnique({ where: { id } });
  if (!conv || (conv.initiatorId !== userId && conv.participantId !== userId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let content: string;
  try {
    const body = await req.json();
    content = body.content;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (!content?.trim() || content.length > 2000) {
    return NextResponse.json({ error: "Invalid message." }, { status: 400 });
  }

  // Blocked check
  const otherId = conv.initiatorId === userId ? conv.participantId : conv.initiatorId;
  const blocked = await prisma.block.findFirst({
    where: {
      OR: [{ blockerId: otherId, blockedId: userId }, { blockerId: userId, blockedId: otherId }],
    },
  });
  if (blocked) return NextResponse.json({ error: "Blocked." }, { status: 403 });

  const message = await prisma.message.create({
    data: { conversationId: id, senderId: userId, content: content.trim() },
    include: { sender: { select: { alias: true } } },
  });

  // Pusher realtime
  try {
    await pusherServer.trigger(`conversation-${id}`, "new-message", {
      id: message.id,
      content: message.content,
      createdAt: message.createdAt,
      sender: { alias: message.sender.alias },
    });
  } catch {
    // Pusher not configured – silent fail
  }

  await createAuditLog({ userId, action: "send_message", req, metadata: { conversationId: id } });

  return NextResponse.json(message, { status: 201 });
}
