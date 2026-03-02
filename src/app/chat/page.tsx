import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import type { Metadata } from "next";

interface ConvUser {
  id: string;
  alias: string;
}

interface Message {
  id: string;
  content: string;
  createdAt: Date;
}

interface Conversation {
  id: string;
  initiatorId: string;
  participantId: string;
  initiator: ConvUser;
  participant: ConvUser;
  messages: Message[];
}

export const metadata: Metadata = {
  title: "Messages - ViTenant",
  description: "View your anonymous roommate conversations.",
};

function stripPhone(content: string) {
  if (content.includes("__PHONE__:")) {
    return "Shared a phone number";
  }
  return content;
}

export default async function ChatPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const userId = session.user.id;

  const conversations: Conversation[] = await prisma.conversation.findMany({
    where: {
      OR: [{ initiatorId: userId }, { participantId: userId }],
      isActive: true,
    },
    select: {
      id: true,
      initiatorId: true,
      participantId: true,
      initiator: { select: { id: true, alias: true } },
      participant: { select: { id: true, alias: true } },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { id: true, content: true, createdAt: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="max-w-2xl mx-auto px-4 pt-14 pb-10">
      <h1 className="text-3xl font-bold text-white mb-2">Messages</h1>
      <p className="text-slate-400 text-sm mb-8">Anonymous chats - only aliases are shown</p>

      {conversations.length === 0 ? (
        <div className="text-center py-16">
          <MessageCircle className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400">No conversations yet.</p>
          <p className="text-slate-500 text-sm mt-2">
            Accept a join request or get accepted to start chatting.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {conversations.map((conv) => {
            const other = conv.initiatorId === userId ? conv.participant : conv.initiator;
            const lastMsg = conv.messages[0];
            return (
              <Link
                key={conv.id}
                href={`/chat/${conv.id}`}
                className="flex items-center gap-4 p-4 card hover:border-slate-700 transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-blue-700 flex items-center justify-center text-white font-bold shrink-0">
                  {other.alias[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-blue-400 font-mono font-medium">{other.alias}</p>
                  {lastMsg ? (
                    <p className="text-slate-400 text-sm truncate">{stripPhone(lastMsg.content)}</p>
                  ) : (
                    <p className="text-slate-600 text-sm italic">No messages yet</p>
                  )}
                </div>
                <div className="shrink-0 text-xs text-slate-600">
                  {lastMsg ? new Date(lastMsg.createdAt).toLocaleDateString("en-IN") : ""}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
