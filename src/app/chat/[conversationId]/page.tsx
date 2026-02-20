import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ChatWindow } from "@/components/ChatWindow";

interface Props {
  params: Promise<{ conversationId: string }>;
}

export default async function ConversationPage({ params }: Props) {
  const { conversationId } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const userId = session.user.id;

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      initiator: { select: { id: true, alias: true } },
      participant: { select: { id: true, alias: true } },
    },
  });

  if (
    !conversation ||
    (conversation.initiatorId !== userId && conversation.participantId !== userId)
  ) {
    notFound();
  }

  const messages = await prisma.message.findMany({
    where: { conversationId },
    include: { sender: { select: { alias: true } } },
    orderBy: { createdAt: "asc" },
  });

  const other =
    conversation.initiatorId === userId
      ? conversation.participant
      : conversation.initiator;

  const currentUserAlias =
    conversation.initiatorId === userId
      ? conversation.initiator.alias
      : conversation.participant.alias;

  return (
    <ChatWindow
      conversationId={conversationId}
      initialMessages={messages.map((m) => ({
        id: m.id,
        content: m.content,
        createdAt: m.createdAt.toISOString(),
        senderAlias: m.sender.alias,
        isOwn: m.senderId === userId,
      }))}
      otherAlias={other.alias}
      currentUserAlias={currentUserAlias}
      currentUserId={userId}
      otherUserId={other.id}
    />
  );
}
