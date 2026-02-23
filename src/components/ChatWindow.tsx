"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, Ban, Lock, Phone } from "lucide-react";

interface Message {
  id: string;
  content: string;
  createdAt: string;
  senderAlias: string;
  isOwn: boolean;
  isRevealed?: boolean;
}

interface Props {
  conversationId: string;
  initialMessages: Message[];
  otherAlias: string;
  currentUserAlias: string;
  /** @deprecated Unused — kept for API compat, will be removed */
  currentUserId?: string;
  otherUserId: string;
}

export function ChatWindow({
  conversationId,
  initialMessages,
  otherAlias,
  currentUserAlias,
  otherUserId,
}: Props) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");
  const [showActions, setShowActions] = useState(false);
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [phoneInput, setPhoneInput] = useState("");
  const [phoneSending, setPhoneSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  // True once a Pusher WebSocket subscription is active — suppresses the
  // fallback polling interval so we don’t make redundant API calls.
  const pusherActiveRef = useRef(false);
  const router = useRouter();

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── Pusher realtime (used if env vars are set) — must be set up before the
  //    polling interval so the ref is flipped before the first poll fires. ──
  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_PUSHER_KEY;
    const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER;
    if (!key || !cluster || key === "your-pusher-key") return;

    let pusherClient: any;
    async function setupPusher() {
      const PusherClient = (await import("pusher-js")).default;
      pusherClient = new PusherClient(key!, { cluster: cluster! });
      const channel = pusherClient.subscribe(`conversation-${conversationId}`);
      pusherActiveRef.current = true; // disable fallback poll
      channel.bind("new-message", (data: any) => {
        setMessages((prev) => {
          if (prev.find((m) => m.id === data.id)) return prev;
          return [
            ...prev,
            {
              id: data.id,
              content: data.content,
              createdAt: data.createdAt,
              senderAlias: data.sender.alias,
              isOwn: data.sender.alias === currentUserAlias,
              isRevealed: false,
            },
          ];
        });
      });
    }
    setupPusher();
    return () => {
      pusherActiveRef.current = false;
      pusherClient?.unsubscribe(`conversation-${conversationId}`);
    };
  }, [conversationId, currentUserAlias]);

  // ── Fallback poll every 3 s — skipped when Pusher WebSocket is active ──
  useEffect(() => {
    const interval = setInterval(async () => {
      if (pusherActiveRef.current) return; // Pusher handles real-time, skip
      const res = await fetch(`/api/conversations/${conversationId}/messages`);
      if (!res.ok) return;
      const data: Array<{ id: string; content: string; createdAt: string; sender: { alias: string } }> = await res.json();
      setMessages((prev) => {
        // Keep temp (optimistic) messages; add any real ones not yet present
        const realIds = new Set(data.map((m) => m.id));
        const temps = prev.filter((m) => m.id.startsWith("temp-"));
        const merged = data.map((m: any) => ({
          id: m.id,
          content: m.content,
          createdAt: m.createdAt,
          senderAlias: m.sender.alias,
          isOwn: m.sender.alias === currentUserAlias,
          isRevealed: m.isRevealed ?? false,
        }));
        // Append any optimistic messages that haven’t been confirmed yet
        const pendingTemps = temps.filter((t) => !realIds.has(t.id));
        return [...merged, ...pendingTemps];
      });
    }, 3000);
    return () => clearInterval(interval);
  }, [conversationId, currentUserAlias]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    const content = input.trim();
    setInput("");

    // Optimistic update — show immediately
    const tempId = `temp-${Date.now()}`;
    const optimistic: Message = {
      id: tempId,
      content,
      createdAt: new Date().toISOString(),
      senderAlias: currentUserAlias,
      isOwn: true,
      isRevealed: false,
    };
    setMessages((prev) => [...prev, optimistic]);

    const res = await fetch(`/api/conversations/${conversationId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });

    if (res.ok) {
      const msg = await res.json();
      // Replace optimistic message with real one
      setMessages((prev) =>
        prev.map((m) =>
          m.id === tempId
            ? { id: msg.id, content: msg.content, createdAt: msg.createdAt, senderAlias: msg.sender?.alias ?? currentUserAlias, isOwn: true }
            : m
        )
      );
    } else {
      // Remove optimistic message on failure
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
    }
  }

  async function sendPhoneNumber() {
    const cleaned = phoneInput.trim();
    if (!cleaned) return;
    setPhoneSending(true);
    const content = `📱__PHONE__:${cleaned}`;
    const res = await fetch(`/api/conversations/${conversationId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });
    if (res.ok) {
      const msg = await res.json();
      setMessages((prev) =>
        prev.find((m) => m.id === msg.id)
          ? prev
          : [...prev, { id: msg.id, content: msg.content, createdAt: msg.createdAt, senderAlias: currentUserAlias, isOwn: true }]
      );
    }
    setPhoneSending(false);
    setShowPhoneModal(false);
    setPhoneInput("");
  }

  async function blockUser() {
    if (!confirm(`Block ${otherAlias}? You won't be able to message each other.`)) return;
    await fetch("/api/moderation/block", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blockedId: otherUserId }),
    });
    router.push("/chat");
  }

  async function reportUser() {
    const reason = prompt(`Reason for reporting ${otherAlias}:`);
    if (!reason?.trim()) return;
    await fetch("/api/moderation/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportedId: otherUserId, reason }),
    });
    alert("Report submitted. Thank you.");
    setShowActions(false);
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 flex flex-col" style={{ height: "calc(100vh - 4rem)" }}>
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
        <div className="flex items-center gap-3">
          <Link href="/chat" className="text-slate-400 hover:text-white">
            ← 
          </Link>
          <div className="w-9 h-9 rounded-full bg-blue-700 flex items-center justify-center text-white font-bold text-sm">
            {otherAlias[0]}
          </div>
          <div>
            <p className="text-blue-400 font-mono font-medium">{otherAlias}</p>
            <p className="text-xs text-slate-500">Anonymous identity</p>
          </div>
        </div>
        <div className="relative">
          <button
            onClick={() => setShowActions(!showActions)}
            className="p-2 text-slate-500 hover:text-white"
          >
            ⋯
          </button>
          {showActions && (
            <div className="absolute right-0 top-full mt-1 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-10 min-w-[150px]">
              <button
                onClick={reportUser}
                className="block w-full text-left px-4 py-2.5 text-sm text-yellow-400 hover:bg-slate-700 flex items-center gap-2"
              >
                <AlertTriangle className="w-3.5 h-3.5" /> Report
              </button>
              <button
                onClick={blockUser}
                className="block w-full text-left px-4 py-2.5 text-sm text-red-400 hover:bg-slate-700 flex items-center gap-2"
              >
                <Ban className="w-3.5 h-3.5" /> Block
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Privacy notice */}
      <div className="bg-blue-950/30 border border-blue-900 rounded-lg px-3 py-2 mb-4 text-xs text-blue-300 text-center flex items-center justify-center gap-1.5">
        <Lock className="w-3 h-3 shrink-0" /> This is an anonymous chat. No real names or contact info shared.
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 pb-4">
        {messages.length === 0 && (
          <p className="text-center text-slate-600 text-sm py-10">
            No messages yet. Say hi!
          </p>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.isOwn ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm ${
                msg.isOwn
                  ? "bg-blue-600 text-white rounded-br-sm"
                  : "bg-slate-800 text-slate-100 rounded-bl-sm"
              }`}
            >
              {!msg.isOwn && (
                <p className="text-blue-300 font-mono text-xs mb-0.5">{msg.senderAlias}</p>
              )}
              {msg.content.startsWith("📱__PHONE__:") ? (
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold opacity-75 mb-0.5">Phone Number</p>
                    <p className="font-mono font-bold text-base tracking-wide">
                      {msg.content.replace("📱__PHONE__:", "")}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="whitespace-pre-wrap break-words">{msg.content}</p>
              )}
              <p className={`text-xs mt-1 flex items-center gap-1 ${msg.isOwn ? "justify-end text-blue-200" : "text-slate-500"}`}>
                {new Date(msg.createdAt).toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
                {msg.isOwn && (
                  <span
                    title={msg.isRevealed ? "Read" : "Delivered"}
                    className={msg.isRevealed ? "text-blue-300" : "text-blue-200/40"}
                  >
                    {msg.isRevealed ? "✓✓" : "✓"}
                  </span>
                )}
              </p>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} className="flex gap-2 pt-4 border-t border-slate-800">
        <button
          type="button"
          onClick={() => setShowPhoneModal(true)}
          className="shrink-0 p-2 text-slate-400 hover:text-green-400 transition-colors"
          title="Share phone number"
        >
          <Phone className="w-5 h-5" />
        </button>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message…"
          className="input flex-1"
          maxLength={2000}
          autoFocus
        />
        <button type="submit" disabled={!input.trim()} className="btn-primary px-5">
          Send
        </button>
      </form>

      {/* Phone number modal */}
      {showPhoneModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <div className="flex justify-center mb-3">
              <Phone className="w-8 h-8 text-green-400" />
            </div>
            <h3 className="text-white font-bold text-lg text-center mb-1">Share Phone Number</h3>

            {/* Disclaimer */}
            <div className="bg-yellow-950/50 border border-yellow-800 rounded-lg px-4 py-3 mb-4 text-xs text-yellow-300 leading-relaxed">
              <p className="font-semibold mb-1 flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> Disclaimer</p>
              <p>
                Sharing your phone number is <strong>entirely voluntary</strong>. Once sent, it is
                visible to the other person and cannot be unsent. ViTenant is not responsible for
                any misuse of personal contact information shared between users.
              </p>
            </div>

            <input
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="e.g. +91 98765 43210"
              className="input w-full mb-4"
              maxLength={20}
              autoFocus
            />

            <div className="flex gap-3">
              <button
                onClick={() => { setShowPhoneModal(false); setPhoneInput(""); }}
                className="btn-secondary flex-1 py-2.5"
              >
                Cancel
              </button>
              <button
                onClick={sendPhoneNumber}
                disabled={phoneSending || !phoneInput.trim()}
                className="btn-primary flex-1 py-2.5"
              >
                {phoneSending ? "Sending…" : "Share"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
