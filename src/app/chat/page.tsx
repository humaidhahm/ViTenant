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
  createdAt: Date;
  initiator: ConvUser;
  participant: ConvUser;
  messages: Message[];
}

// Conversations started before the 2026 archive rollover belong to the 2026 session.
const SESSION_2027_START = new Date("2026-12-24T17:00:00.000Z");

export const metadata: Metadata = {
  title: "Messages - ViTenant 2.0",
  description: "View your anonymous roommate conversations.",
};

function stripPhone(content: string) {
  if (content.includes("__PHONE__:")) {
    return "Shared a phone number";
  }
  return content;
}

function ConversationRow({ conv, userId }: { conv: Conversation; userId: string }) {
  const other = conv.initiatorId === userId ? conv.participant : conv.initiator;
  const lastMsg = conv.messages[0];
  return (
    <Link
      href={`/chat/${conv.id}`}
      className="flex items-center gap-4 p-4 card hover:bg-[#0b1228] transition-colors"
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
}

function SessionDivider({ label, count }: { label: string; count: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 shrink-0">
        {label}
      </span>
      <span className="text-[11px] font-medium text-slate-500 bg-slate-800/80 px-2 py-0.5 rounded-full shrink-0">
        {count}
      </span>
      <div className="flex-1 h-px bg-slate-800/80" />
    </div>
  );
}

export default async function ChatPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const userId = session.user.id;

  const conversations: Conversation[] = await prisma.conversation.findMany({
    where: {
      OR: [{ initiatorId: userId }, { participantId: userId }],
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
    take: 200,
  });

  const session2027 = conversations.filter((c) => c.createdAt >= SESSION_2027_START);
  const session2026 = conversations.filter((c) => c.createdAt < SESSION_2027_START);

  return (
    <div className="max-w-2xl mx-auto px-4 pt-10 sm:pt-12 pb-10">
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
        <div className="space-y-8">
          <section className="space-y-3">
            <SessionDivider label="2027 Session" count={session2027.length} />
            {session2027.length === 0 ? (
              <p className="text-slate-500 text-sm py-2">No 2027 session chats yet.</p>
            ) : (
              <div className="space-y-2">
                {session2027.map((conv) => (
                  <ConversationRow key={conv.id} conv={conv} userId={userId} />
                ))}
              </div>
            )}
          </section>

          {session2026.length > 0 && (
            <section className="space-y-3">
              <SessionDivider label="2026 Session" count={session2026.length} />
              <div className="space-y-2">
                {session2026.map((conv) => (
                  <ConversationRow key={conv.id} conv={conv} userId={userId} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
