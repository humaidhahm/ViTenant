"use client";
import { useEffect, useState, useRef } from "react";
import { Megaphone, ClipboardList, MessageCircle, Bell, X, Check } from "lucide-react";
import Link from "next/link";

const LS_KEY = "vitenant_read_notif_ids";

function getReadIds(): Set<string> {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveReadIds(ids: Set<string>) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify([...ids]));
  } catch {}
}

interface AdminNotification {
  id: string;
  message: string;
  createdAt: string;
}

interface AlertCounts {
  requests: number;
  messages: number;
}

export function AdminNotificationsPanel() {
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [counts, setCounts] = useState<AlertCounts>({ requests: 0, messages: 0 });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setReadIds(getReadIds());
  }, []);

  useEffect(() => {
    let prevScrollY = window.scrollY;
    let offset = 0;
    let rafId: number;
    let resetTimer: ReturnType<typeof setTimeout> | null = null;
    let isReturning = false;

    function applyTransform(o: number, animated: boolean) {
      if (!panelRef.current) return;
      panelRef.current.style.transition = animated
        ? "transform 0.85s cubic-bezier(0.25, 0.46, 0.45, 0.94)"
        : "none";
      panelRef.current.style.transform = `translateY(calc(-50% + ${o}px))`;
    }

    function loop() {
      rafId = requestAnimationFrame(loop);
      const currentScrollY = window.scrollY;
      const delta = currentScrollY - prevScrollY;
      prevScrollY = currentScrollY;

      if (Math.abs(delta) > 0.1) {
        isReturning = false;
        offset = Math.max(-140, Math.min(140, offset + delta * 0.4));
        applyTransform(offset, false);

        if (resetTimer) clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          isReturning = true;
          offset = 0;
          applyTransform(0, true);
        }, 650);
      }
    }

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      if (resetTimer) clearTimeout(resetTimer);
    };
  }, []);

  useEffect(() => {
    async function load() {
      try {
        const [adminRes, notifRes] = await Promise.all([
          fetch("/api/admin-notifications"),
          fetch("/api/notifications"),
        ]);
        if (adminRes.ok) {
          const data = await adminRes.json();
          setNotifications(data.notifications ?? []);
        }
        if (notifRes.ok) {
          setCounts(await notifRes.json());
        }
      } catch {}
    }
    load();
    const id = setInterval(load, 30_000);
    return () => clearInterval(id);
  }, []);

  function dismiss(id: string) {
    setReadIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      saveReadIds(next);
      return next;
    });
  }

  const unreadNotifCount = notifications.filter((n) => !readIds.has(n.id)).length;
  const totalCount = counts.requests + counts.messages + unreadNotifCount;

  return (
    <div
      ref={panelRef}
      className="fixed right-4 top-1/2 z-50 pointer-events-auto flex items-start"
      style={{ transform: "translateY(-50%)" }}
    >
      {/* Mobile-only toggle tab */}
      <button
        className="sm:hidden flex flex-col items-center justify-center w-7 bg-[#0a0f20] border border-slate-700 rounded-lg shadow-lg h-16 mr-1"
        onClick={() => setMobileOpen((o) => !o)}
        aria-label="Toggle notifications"
      >
        {mobileOpen ? (
          <X className="w-3.5 h-3.5 text-slate-400" />
        ) : (
          <>
            <Bell className="w-3.5 h-3.5 text-slate-300" />
            {totalCount > 0 && (
              <span className="bg-red-500 text-white text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center mt-1 leading-none">
                {totalCount > 9 ? "9+" : totalCount}
              </span>
            )}
          </>
        )}
      </button>

      {/* Panel — always visible on desktop, toggle-controlled on mobile */}
      <div className={`w-64 bg-[#0a0f20] border border-slate-700/80 rounded-xl shadow-2xl max-h-[70vh] flex-col ${mobileOpen ? "flex" : "hidden"} sm:flex`}>
        {/* Header */}
        <div className="flex items-center gap-2 px-3 py-2.5 border-b border-slate-700/60 bg-slate-900/80 rounded-t-xl shrink-0">
          <span className="text-slate-200 font-semibold text-xs">Notifications</span>
          {totalCount > 0 && (
            <span className="bg-red-500 text-white text-[9px] font-bold rounded-full px-1.5 py-0.5 leading-none ml-auto">
              {totalCount}
            </span>
          )}
        </div>

        <div className="overflow-y-auto flex-1 p-2 space-y-1.5">
          {/* Pending Requests */}
          <Link href="/requests" className="flex items-center gap-2.5 p-2.5 rounded-lg bg-orange-950/30 border border-orange-900/40 hover:bg-orange-950/50 transition-colors">
            <ClipboardList className="w-4 h-4 text-orange-400 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-orange-300">Pending Requests</p>
              <p className="text-[10px] text-slate-400">
                {counts.requests > 0 ? `${counts.requests} awaiting your response` : "No pending requests"}
              </p>
            </div>
            {counts.requests > 0 && (
              <span className="bg-orange-500 text-white text-[9px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 shrink-0">
                {counts.requests}
              </span>
            )}
          </Link>

          {/* Unread Messages */}
          <Link href="/chat" className="flex items-center gap-2.5 p-2.5 rounded-lg bg-cyan-950/30 border border-cyan-900/40 hover:bg-cyan-950/50 transition-colors">
            <MessageCircle className="w-4 h-4 text-cyan-400 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-cyan-300">Unread Messages</p>
              <p className="text-[10px] text-slate-400">
                {counts.messages > 0 ? `${counts.messages} unread` : "No unread messages"}
              </p>
            </div>
            {counts.messages > 0 && (
              <span className="bg-cyan-500 text-white text-[9px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 shrink-0">
                {counts.messages}
              </span>
            )}
          </Link>

          {/* Admin Alerts */}
          <div className="pt-1">
            <p className="text-[9px] text-slate-600 uppercase tracking-widest px-1 mb-1">Admin Alerts</p>
            {notifications.length === 0 ? (
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-800/40 border border-slate-700/40">
                <Megaphone className="w-4 h-4 text-slate-600 shrink-0" />
                <p className="text-[10px] text-slate-600">No admin alerts at this time</p>
              </div>
            ) : (
              notifications.map((n) => {
                const isRead = readIds.has(n.id);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => !isRead && dismiss(n.id)}
                    className={`w-full text-left mb-1.5 rounded-lg p-2.5 transition-colors bg-fuchsia-950/30 border border-fuchsia-900/50 ${isRead ? "cursor-default" : "cursor-pointer hover:bg-fuchsia-950/50"}`}
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      {isRead ? (
                        <Check className="w-3 h-3 text-fuchsia-400 shrink-0" />
                      ) : (
                        <Megaphone className="w-3 h-3 text-fuchsia-400 shrink-0" />
                      )}
                      <span className="text-[10px] font-semibold text-fuchsia-300">
                        {isRead ? "Dismissed" : "Admin Notice"}
                      </span>
                      <span className="text-slate-600 text-[9px] ml-auto shrink-0">
                        {new Date(n.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })}
                      </span>
                    </div>
                    <p className="text-[10px] leading-relaxed whitespace-pre-line text-fuchsia-100">{n.message}</p>
                    {!isRead && (
                      <p className="text-[9px] text-slate-600 mt-1.5">Click to dismiss</p>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
