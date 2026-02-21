"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";

interface ConvUser { id: string; alias: string; }
interface Message { id: string; content: string; createdAt: string; }
interface Conversation {
  id: string;
  initiatorId: string;
  participantId: string;
  initiator: ConvUser;
  participant: ConvUser;
  messages: Message[];
}

function stripPhone(content: string) {
  if (content.startsWith("📱__PHONE__:")) return "Shared a phone number";
  return content;
}

export default function ChatPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchConversations = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/conversations");
      if (res.ok) setConversations(await res.json());
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "unauthenticated") { router.push("/login"); return; }
    if (status === "authenticated") fetchConversations();
  }, [status, router, fetchConversations]);

  // Refresh every 10s silently & on window focus
  useEffect(() => {
    if (status !== "authenticated") return;
    const interval = setInterval(() => fetchConversations(true), 10000);
    const onFocus = () => fetchConversations(true);
    window.addEventListener("focus", onFocus);
    return () => { clearInterval(interval); window.removeEventListener("focus", onFocus); };
  }, [status, fetchConversations]);

  if (status === "loading" || loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10">
        <div className="flex items-center gap-3 text-slate-400">
          <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          Loading messages…
        </div>
      </div>
    );
  }

  const userId = (session?.user as any)?.id;

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-white mb-2">Messages</h1>
      <p className="text-slate-400 text-sm mb-8">Anonymous chats — only aliases are shown</p>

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
