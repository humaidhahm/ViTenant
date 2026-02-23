import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Feedback — Admin" };

const TYPE_BADGE: Record<string, string> = {
  Bug:        "bg-red-900/60 text-red-300 border-red-700",
  Suggestion: "bg-amber-900/60 text-amber-300 border-amber-700",
  Other:      "bg-slate-700/60 text-slate-300 border-slate-600",
};

export default async function AdminFeedbackPage({
  searchParams,
}: {
  searchParams: Promise<{ secret?: string }>;
}) {
  const { secret } = await searchParams;

  if (!secret || secret !== process.env.ADMIN_SECRET) {
    redirect("/");
  }

  const items = await prisma.feedback.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const bugs        = items.filter((i) => i.type === "Bug");
  const suggestions = items.filter((i) => i.type === "Suggestion");
  const others      = items.filter((i) => i.type === "Other");

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-white mb-1">Feedback & Bug Reports</h1>
      <p className="text-slate-500 text-sm mb-6">
        {items.length} total — {bugs.length} bugs · {suggestions.length} suggestions · {others.length} other
      </p>

      {items.length === 0 && (
        <p className="text-slate-500">No feedback submitted yet.</p>
      )}

      <div className="space-y-4">
        {items.map((item) => (
          <div
            key={item.id}
            className={`rounded-xl border p-5 ${
              item.resolved ? "opacity-50 border-slate-800 bg-slate-900/40" : "border-slate-700 bg-slate-900"
            }`}
          >
            <div className="flex items-start gap-3 flex-wrap">
              {/* Type badge */}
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

            <h2 className="text-white font-semibold mt-2 text-base">{item.title}</h2>
            <p className="text-slate-400 text-sm mt-1 whitespace-pre-wrap">{item.description}</p>

            <div className="mt-3 flex gap-4 text-xs text-slate-500">
              {item.alias && <span>Alias: <span className="text-blue-400">{item.alias}</span></span>}
              {item.email && <span>Email: <span className="text-slate-300">{item.email}</span></span>}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-8 text-xs text-slate-600">
        Bookmark this page. To mark items resolved, use Supabase Table Editor and set <code>resolved = true</code>.
      </p>
    </div>
  );
}
