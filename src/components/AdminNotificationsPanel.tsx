"use client";
import { useEffect, useState } from "react";
import { Megaphone, X, ChevronRight, ChevronLeft } from "lucide-react";

interface AdminNotification {
  id: string;
  message: string;
  createdAt: string;
}

export function AdminNotificationsPanel() {
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/admin-notifications");
        if (res.ok) {
          const data = await res.json();
          const notes: AdminNotification[] = data.notifications ?? [];
          setNotifications(notes);
          if (notes.length > 0 && !dismissed) setOpen(true);
        }
      } catch {}
    }
    load();
    const id = setInterval(load, 60_000);
    return () => clearInterval(id);
  }, [dismissed]);

  return (
    <div className="fixed right-0 top-1/3 z-50 flex items-start pointer-events-none">
      {/* Collapsed tab — always visible */}
      {!open && (
        <button
          onClick={() => { setOpen(true); setDismissed(false); }}
          className="pointer-events-auto flex flex-col items-center gap-1 bg-fuchsia-900/90 hover:bg-fuchsia-800 border border-fuchsia-700 text-fuchsia-200 rounded-l-xl px-1.5 py-3 shadow-lg backdrop-blur-sm transition-colors"
          title="Show admin notifications"
        >
          <Megaphone className="w-4 h-4" />
          <span className="text-[10px] font-bold [writing-mode:vertical-rl] rotate-180 tracking-wide">
            ALERTS
          </span>
          {notifications.length > 0 && (
            <span className="bg-fuchsia-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
              {notifications.length}
            </span>
          )}
          <ChevronLeft className="w-3 h-3" />
        </button>
      )}

      {/* Expanded panel */}
      {open && (
        <div className="pointer-events-auto w-72 sm:w-80 bg-slate-900/95 border border-fuchsia-800 rounded-l-xl shadow-2xl backdrop-blur-sm max-h-[70vh] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-fuchsia-900/60 bg-fuchsia-950/40 rounded-tl-xl shrink-0">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-fuchsia-400" />
              <span className="text-fuchsia-200 font-semibold text-sm">Admin Alerts</span>
              <span className="bg-fuchsia-600 text-white text-[10px] font-bold rounded-full px-1.5 py-0.5 leading-none">
                {notifications.length}
              </span>
            </div>
            <button
              onClick={() => { setOpen(false); setDismissed(true); }}
              className="text-slate-400 hover:text-white transition-colors p-0.5 rounded"
              title="Collapse"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Notifications list */}
          <div className="overflow-y-auto flex-1 p-3 space-y-2 scrollbar-thin scrollbar-track-slate-900 scrollbar-thumb-fuchsia-900">
            {notifications.length === 0 ? (
              <p className="text-slate-500 text-xs text-center py-4">No admin alerts at this time.</p>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="bg-fuchsia-950/30 border border-fuchsia-900/50 rounded-lg p-3">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <Megaphone className="w-3 h-3 text-fuchsia-400 shrink-0" />
                    <span className="text-fuchsia-300 text-xs font-semibold">Admin Notice</span>
                    <span className="text-slate-500 text-[10px] ml-auto shrink-0">
                      {new Date(n.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </span>
                  </div>
                  <p className="text-fuchsia-100 text-xs leading-relaxed whitespace-pre-line">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
