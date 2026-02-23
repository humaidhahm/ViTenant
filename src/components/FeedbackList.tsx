"use client";
import { useState } from "react";

type FeedbackItem = {
  id: string;
  type: string;
  title: string;
  description: string;
  email: string | null;
  alias: string | null;
  resolved: boolean;
  createdAt: string;
};

const TYPE_BADGE: Record<string, string> = {
  Bug:        "bg-red-900/60 text-red-300 border-red-700",
  Suggestion: "bg-amber-900/60 text-amber-300 border-amber-700",
  Other:      "bg-slate-700/60 text-slate-300 border-slate-600",
};

export function FeedbackList({ initial }: { initial: FeedbackItem[] }) {
  const [items, setItems] = useState(initial);
  const [filter, setFilter] = useState<"all" | "open" | "resolved">("open");

  async function toggleResolved(id: string, current: boolean) {
    await fetch(`/api/admin/feedback/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resolved: !current }),
    });
    setItems((prev) => prev.map((i) => i.id === id ? { ...i, resolved: !current } : i));
  }

  const shown = items.filter((i) =>
    filter === "all" ? true : filter === "open" ? !i.resolved : i.resolved
  );

  const bugs  = items.filter((i) => i.type === "Bug").length;
  const open  = items.filter((i) => !i.resolved).length;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Feedback & Reports</h1>
          <p className="text-slate-500 text-sm">{items.length} total · {bugs} bugs · {open} unresolved</p>
        </div>
        <div className="flex gap-1">
          {(["all", "open", "resolved"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                filter === f ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 && (
        <p className="text-slate-600 text-sm">Nothing here.</p>
      )}

      <div className="space-y-3">
        {shown.map((item) => (
          <div
            key={item.id}
            className={`rounded-xl border p-5 transition-opacity ${
              item.resolved ? "opacity-50 border-slate-800 bg-slate-900/40" : "border-slate-700 bg-slate-900"
            }`}
          >
            <div className="flex items-start gap-2 flex-wrap">
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${TYPE_BADGE[item.type] ?? TYPE_BADGE.Other}`}>
                {item.type}
              </span>
              {item.resolved && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full border bg-green-900/40 text-green-400 border-green-800">
                  Resolved
                </span>
              )}
              <span className="ml-auto text-xs text-slate-500">
                {new Date(item.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
              </span>
            </div>

            <h2 className="text-white font-semibold mt-2">{item.title}</h2>
            <p className="text-slate-400 text-sm mt-1 whitespace-pre-wrap">{item.description}</p>

            <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
              {item.alias && <span>Alias: <span className="text-blue-400">{item.alias}</span></span>}
              {item.email && <span>Email: <span className="text-slate-300">{item.email}</span></span>}
              <button
                onClick={() => toggleResolved(item.id, item.resolved)}
                className={`ml-auto text-xs px-3 py-1 rounded-lg border transition-colors font-semibold ${
                  item.resolved
                    ? "border-slate-700 text-slate-500 hover:text-white hover:border-slate-600"
                    : "border-green-800 text-green-400 hover:bg-green-900/30"
                }`}
              >
                {item.resolved ? "Mark Open" : "Mark Resolved"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
