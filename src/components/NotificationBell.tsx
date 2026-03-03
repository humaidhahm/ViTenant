"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";

export function NotificationBell() {
  const [counts, setCounts] = useState({ requests: 0, messages: 0 });

  async function refresh() {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) setCounts(await res.json());
    } catch {}
  }

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 120_000);
    return () => clearInterval(id);
  }, []);

  const total = counts.requests + counts.messages;

  return (
    <Link
      href="/requests"
      className="relative p-2 text-slate-400 hover:text-white transition-colors"
      title={`${counts.requests} pending request${counts.requests !== 1 ? "s" : ""}${counts.messages > 0 ? `, ${counts.messages} unread message${counts.messages !== 1 ? "s" : ""}` : ""}`}
    >
      <Bell className="w-5 h-5" />
      {total > 0 && (
        <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 leading-none">
          {total > 99 ? "99+" : total}
        </span>
      )}
    </Link>
  );
}
