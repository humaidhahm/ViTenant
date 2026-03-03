"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { useSession } from "next-auth/react";
import { MessageCircle, Phone, Lock, AlertTriangle, X } from "lucide-react";

interface Conversation {
  id: string;
  initiatorId: string;
  participantId: string;
  initiator: { id: string; alias: string };
  participant: { id: string; alias: string };
  messages: { id: string; content: string; createdAt: string }[];
}

interface Message {
  id: string;
  content: string;
  createdAt: string;
  sender: { alias: string };
}

type View = "list" | "chat";

// ── localStorage helpers for unread tracking ─────────────────────
function getLastSeen(convId: string): number {
  if (typeof window === "undefined") return 0;
  return Number(localStorage.getItem(`vitenant_seen_${convId}`) ?? 0);
}
function setLastSeen(convId: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(`vitenant_seen_${convId}`, String(Date.now()));
}
function countUnread(conversations: Conversation[]): number {
  return conversations.filter((c) => {
    const last = c.messages[0];
    if (!last) return false;
    return new Date(last.createdAt).getTime() > getLastSeen(c.id);
  }).length;
}

export function GlobalChatPopup() {
  const { data: session, status } = useSession();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("list");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loadingConvs, setLoadingConvs] = useState(false);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [input, setInput] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [phoneInput, setPhoneInput] = useState("");
  const [phoneSending, setPhoneSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentAlias = session?.user?.alias as string | undefined;

  // ── Fetch conversations ──────────────────────────────────────────
  const fetchConversations = useCallback(async () => {
    setLoadingConvs(true);
    try {
      const res = await fetch("/api/conversations");
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
        setUnreadCount(countUnread(data));
      }
    } finally {
      setLoadingConvs(false);
    }
  }, []);

  useEffect(() => {
    if (open && status === "authenticated") fetchConversations();
  }, [open, status, fetchConversations]);

  // ── Poll for unread count every 30s even when popup is closed ──────────
  useEffect(() => {
    if (status !== "authenticated") return;
    const interval = setInterval(async () => {
      const res = await fetch("/api/conversations");
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
        setUnreadCount(countUnread(data));
      }
    }, 120000);
    return () => clearInterval(interval);
  }, [status]);

  // ── Fetch messages for active conversation ───────────────────────
  const fetchMessages = useCallback(async (convId: string, silent = false) => {
    if (!silent) setLoadingMsgs(true);
    try {
      const res = await fetch(`/api/conversations/${convId}/messages`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
        // mark as read — this conversation contributed 1 to the count
        setLastSeen(convId);
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } finally {
      if (!silent) setLoadingMsgs(false);
    }
  }, []);

  useEffect(() => {
    if (activeConv) {
      fetchMessages(activeConv.id);
    }
  }, [activeConv, fetchMessages]);

  // ── Auto-scroll to bottom ─────────────────────────────────────────
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── Focus input when opening chat view ───────────────────────────
  useEffect(() => {
    if (view === "chat") setTimeout(() => inputRef.current?.focus(), 100);
  }, [view]);

  // ── Poll messages every 3s when chat view is active ──────────────
  useEffect(() => {
    if (!activeConv || view !== "chat") return;
    const interval = setInterval(async () => {
      const res = await fetch(`/api/conversations/${activeConv.id}/messages`);
      if (!res.ok) return;
      const data: Message[] = await res.json();
      setMessages((prev) => {
        // Keep any un-confirmed optimistic (temp-*) messages
        const realIds = new Set(data.map((m) => m.id));
        const pendingTemps = prev.filter((m) => m.id.startsWith("temp-") && !realIds.has(m.id));
        return [...data, ...pendingTemps];
      });
      setLastSeen(activeConv.id);
    }, 3000);
    return () => clearInterval(interval);
  }, [activeConv, view]);

  // ── Send message ──────────────────────────────────────────────────
  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || !activeConv) return;
    const content = input.trim();
    setInput("");

    // Optimistic update — show immediately
    const tempId = `temp-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: tempId, content, createdAt: new Date().toISOString(), sender: { alias: currentAlias ?? "" } },
    ]);

    const res = await fetch(`/api/conversations/${activeConv.id}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });
    if (res.ok) {
      const msg = await res.json();
      // Replace temp with real message
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? msg : m))
      );
    } else {
      // Remove optimistic message on failure
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
    }
  }
  // ── Send phone number ─────────────────────────────────────────
  async function sendPhoneNumber() {
    if (!phoneInput.trim() || !activeConv) return;
    setPhoneSending(true);
    const content = `📱__PHONE__:${phoneInput.trim()}`;
    try {
      const res = await fetch(`/api/conversations/${activeConv.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (res.status === 401) {
        // Session expired — don't crash, just close modal
        setShowPhoneModal(false);
        setPhoneInput("");
        return;
      }
      if (res.ok) {
        const msg = await res.json();
        setMessages((prev) => (prev.find((m) => m.id === msg.id) ? prev : [...prev, msg]));
      }
    } catch {
      // Network error — silently ignore, don't log out
    } finally {
      setPhoneSending(false);
      setShowPhoneModal(false);
      setPhoneInput("");
    }
  }
  // ── Open a conversation ───────────────────────────────────────────
  function openConversation(conv: Conversation) {
    // Determine if this conversation was actually unread BEFORE marking it seen
    const last = conv.messages[0];
    const wasUnread = !!last && new Date(last.createdAt).getTime() > getLastSeen(conv.id);
    setLastSeen(conv.id);
    if (wasUnread) setUnreadCount((prev) => Math.max(0, prev - 1));
    setActiveConv(conv);
    setMessages([]);
    setView("chat");
  }

  // ── Back to list ──────────────────────────────────────────────────
  function goBack() {
    setView("list");
    setActiveConv(null);
    setMessages([]);
    fetchConversations();
  }

  if (status !== "authenticated") return null;

  const otherUser = (conv: Conversation) =>
    conv.initiatorId === session!.user!.id ? conv.participant : conv.initiator;

  const isOwn = (msg: Message) => msg.sender.alias === currentAlias;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {/* ── Popup panel ─────────────────────────────────────────── */}
      {open && (
        <div
          className="w-80 sm:w-96 rounded-2xl shadow-2xl border border-slate-700 bg-slate-950 flex flex-col overflow-hidden relative"
          style={{ height: 480 }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800 shrink-0">
            {view === "chat" && activeConv ? (
              <div className="flex items-center gap-2 min-w-0">
                <button
                  onClick={goBack}
                  className="text-slate-400 hover:text-white mr-1 shrink-0"
                  aria-label="Back"
                >
                  ←
                </button>
                <div className="w-7 h-7 rounded-full bg-blue-700 flex items-center justify-center text-white text-xs font-bold shrink-0">
                  {otherUser(activeConv).alias[0]}
                </div>
                <p className="text-blue-400 font-mono text-sm font-medium truncate">
                  {otherUser(activeConv).alias}
                </p>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-blue-400" />
                <span className="text-white font-semibold text-sm">Messages</span>
              </div>
            )}
            <button
              onClick={() => setOpen(false)}
              className="text-slate-500 hover:text-white shrink-0 ml-2"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* ── List view ──────────────────────────────────────── */}
          {view === "list" && (
            <div className="flex-1 overflow-y-auto chat-scroll">
              {loadingConvs ? (
                <div className="flex items-center justify-center h-full text-slate-500 text-sm">
                  Loading…
                </div>
              ) : conversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center px-6">
                  <MessageCircle className="w-10 h-10 text-slate-600 mb-3" />
                  <p className="text-slate-400 text-sm">No conversations yet.</p>
                  <p className="text-slate-600 text-xs mt-1">
                    Accept a join request to start chatting.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-800">
                  {conversations.map((conv) => {
                    const other = otherUser(conv);
                    const last = conv.messages[0];
                    return (
                      <li key={conv.id}>
                        <button
                          onClick={() => openConversation(conv)}
                          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-800/60 transition-colors text-left"
                        >
                          <div className="w-9 h-9 rounded-full bg-blue-700 flex items-center justify-center text-white font-bold text-sm shrink-0">
                            {other.alias[0]}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-blue-400 font-mono text-sm font-medium">
                              {other.alias}
                            </p>
                            {last ? (
                              <p className="text-slate-500 text-xs truncate">{last.content}</p>
                            ) : (
                              <p className="text-slate-700 text-xs italic">No messages yet</p>
                            )}
                          </div>
                          {last && (
                            <span className="text-slate-700 text-xs shrink-0">
                              {new Date(last.createdAt).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                              })}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {/* ── Chat view ──────────────────────────────────────── */}
          {view === "chat" && (
            <>
              {/* Privacy banner */}
              <div className="px-3 py-1.5 bg-blue-950/40 border-b border-blue-900/50 shrink-0">
                <p className="text-xs text-blue-400 text-center flex items-center justify-center gap-1.5">
                  <Lock className="w-3 h-3" /> Anonymous chat — aliases only
                </p>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto chat-scroll px-3 py-3 space-y-2">
                {loadingMsgs ? (
                  <div className="flex items-center justify-center h-full text-slate-500 text-sm">
                    Loading…
                  </div>
                ) : messages.length === 0 ? (
                  <p className="text-center text-slate-600 text-xs py-6">No messages yet. Say hi!</p>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${isOwn(msg) ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[78%] px-3 py-2 rounded-2xl text-sm ${
                          isOwn(msg)
                            ? "bg-blue-600 text-white rounded-br-sm"
                            : "bg-slate-800 text-slate-100 rounded-bl-sm"
                        }`}
                      >
                        {!isOwn(msg) && (
                          <p className="text-blue-300 font-mono text-xs mb-0.5">
                            {msg.sender.alias}
                          </p>
                        )}
                        <p className="whitespace-pre-wrap break-words leading-snug">
                          {msg.content.startsWith("📱__PHONE__:") ? (
                            <span className="flex items-center gap-2">
                              <Phone className="w-4 h-4 shrink-0" />
                              <span>
                                <span className="block text-xs font-semibold opacity-75 mb-0.5">Phone Number</span>
                                <span className="font-mono font-bold tracking-wide">
                                  {msg.content.replace("📱__PHONE__:", "")}
                                </span>
                              </span>
                            </span>
                          ) : msg.content}
                        </p>
                        <p
                          className={`text-xs mt-0.5 ${
                            isOwn(msg) ? "text-blue-200" : "text-slate-500"
                          }`}
                        >
                          {new Date(msg.createdAt).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>
                  ))
                )}
                <div ref={bottomRef} />
              </div>

              {/* Input */}
              <form
                onSubmit={sendMessage}
                className="flex gap-2 px-3 py-3 border-t border-slate-800 shrink-0"
              >
                <button
                  type="button"
                  onClick={() => setShowPhoneModal(true)}
                  className="shrink-0 text-slate-400 hover:text-green-400 transition-colors"
                  title="Share phone number"
                >
                  <Phone className="w-4 h-4" />
                </button>
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type a message…"
                  className="flex-1 bg-slate-800 text-white text-sm rounded-xl px-3 py-2 outline-none focus:ring-1 focus:ring-blue-600 placeholder-slate-600"
                  maxLength={2000}
                />
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-xl px-4 py-2 text-sm font-medium transition-colors shrink-0"
                >
                  ↑
                </button>
              </form>

              {/* Phone number modal */}
              {showPhoneModal && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/70 backdrop-blur-sm rounded-2xl px-4">
                  <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 w-full shadow-2xl">
                    <div className="flex justify-center mb-2">
                      <Phone className="w-7 h-7 text-green-400" />
                    </div>
                    <h3 className="text-white font-bold text-base text-center mb-3">Share Phone Number</h3>
                    <div className="bg-yellow-950/60 border border-yellow-800 rounded-lg px-3 py-2.5 mb-3 text-xs text-yellow-300 leading-relaxed">
                      <p className="font-semibold mb-1 flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> Disclaimer</p>
                      <p>
                        Sharing is <strong>voluntary</strong>. Once sent it cannot be unsent.
                        ViTenant is not responsible for misuse of contact info shared between users.
                      </p>
                    </div>
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="e.g. +91 98765 43210"
                      className="w-full bg-slate-800 text-white text-sm rounded-xl px-3 py-2 outline-none focus:ring-1 focus:ring-blue-600 placeholder-slate-600 mb-3"
                      maxLength={20}
                      autoFocus
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => { setShowPhoneModal(false); setPhoneInput(""); }}
                        className="flex-1 py-2 rounded-xl border border-slate-600 text-slate-300 text-sm hover:bg-slate-800 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={sendPhoneNumber}
                        disabled={phoneSending || !phoneInput.trim()}
                        className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-sm font-medium transition-colors"
                      >
                        {phoneSending ? "…" : "Share"}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ── Toggle button ──────────────────────────────────────────── */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-500 shadow-lg hover:shadow-blue-500/30 text-white flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95"
        aria-label="Toggle chat"
      >
        {!open && unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-white text-xs font-bold flex items-center justify-center shadow-md">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
        {open ? (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-6 h-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-6 h-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
        )}
      </button>
    </div>
  );
}
