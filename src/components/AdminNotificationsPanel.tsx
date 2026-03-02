"use client";
import { useEffect, useState } from "react";
import { Megaphone } from "lucide-react";

interface AdminNotification {
  id: string;
  message: string;
  createdAt: string;
}

export function AdminNotificationsPanel() {
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/admin-notifications");
        if (res.ok) {
          const data = await res.json();
          setNotifications(data.notifications ?? []);
        }
      } catch {}
    }
    load();
    const id = setInterval(load, 60_000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="fixed right-0 top-1/3 z-50 pointer-events-auto">
      <div className="w-64 sm:w-72 bg-slate-900/95 border border-fuchsia-800 border-r-0 rounded-l-xl shadow-2xl backdrop-blur-sm max-h-[60vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center gap-2 px-4 py-3 border-b border-fuchsia-900/60 bg-fuchsia-950/40 rounded-tl-xl shrink-0">
          <Megaphone className="w-4 h-4 text-fuchsia-400" />
          <span className="text-fuchsia-200 font-semibold text-sm">Admin Alerts</span>
          {notifications.length > 0 && (
            <span className="bg-fuchsia-600 text-white text-[10px] font-bold rounded-full px-1.5 py-0.5 leading-none ml-1">
              {notifications.length}
            </span>
          )}
        </div>

        {/* Notifications list */}
        <div className="overflow-y-auto flex-1 p-3 space-y-2">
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
    </div>
  );
}
