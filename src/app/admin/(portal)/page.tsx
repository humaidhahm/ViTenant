import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Dashboard — Admin" };

function StatCard({ label, value, sub, color = "text-white" }: {
  label: string; value: number | string; sub?: string; color?: string;
}) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <p className="text-xs text-slate-500 font-semibold uppercase tracking-widest mb-1">{label}</p>
      <p className={`text-3xl font-black ${color}`}>{value}</p>
      {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-widest mb-3 mt-8">{children}</h2>;
}

export default async function AdminDashboardPage() {
  try {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      newUsersWeek,
      newUsersMonth,
      totalListings,
      activeListings,
      totalRequests,
      pendingRequests,
      acceptedRequests,
      totalConversations,
      totalMessages,
      totalFeedback,
      bugReports,
      unresolvedFeedback,
      blockedUsers,
      totalBlocks,
      totalReports,
      recentUsers,
      usersByYear,
      usersByGender,
      nriCount,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: weekAgo } } }),
      prisma.user.count({ where: { createdAt: { gte: monthAgo } } }),
      prisma.listing.count(),
      prisma.listing.count({ where: { isActive: true } }),
      prisma.joinRequest.count(),
      prisma.joinRequest.count({ where: { status: "pending" } }),
      prisma.joinRequest.count({ where: { status: "accepted" } }),
      prisma.conversation.count(),
      prisma.message.count(),
      prisma.feedback.count(),
      prisma.feedback.count({ where: { type: "Bug" } }),
      prisma.feedback.count({ where: { resolved: false } }),
      prisma.user.count({ where: { isBlocked: true } }),
      prisma.block.count(),
      prisma.report.count(),
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
        select: { alias: true, email: true, createdAt: true, yearOfStudy: true, gender: true, cgpa: true },
      }),
      prisma.user.groupBy({ by: ["yearOfStudy"], _count: { id: true }, orderBy: { yearOfStudy: "asc" } }),
      prisma.user.groupBy({ by: ["gender"], _count: { id: true } }),
      prisma.user.count({ where: { isNri: true } }),
    ]);

    const missingCgpa = await prisma.user.count({ where: { cgpa: null, gender: { not: null } } }); // onboarded but no CGPA

    return (
      <div>
        <h1 className="text-2xl font-bold text-white mb-0.5">Dashboard</h1>
        <p className="text-slate-500 text-sm mb-2">
        {new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Kolkata" })}
      </p>

      {/* ── Users ─────────────────────────────────── */}
      <SectionTitle>Users</SectionTitle>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Total Users" value={totalUsers} color="text-blue-400" />
        <StatCard label="New This Week" value={newUsersWeek} sub={`${newUsersMonth} this month`} color="text-emerald-400" />
        <StatCard label="NRI Students" value={nriCount} sub={`${totalUsers - nriCount} non-NRI`} />
        <StatCard label="Missing CGPA" value={missingCgpa} sub="onboarded, no CGPA" color={missingCgpa > 0 ? "text-amber-400" : "text-white"} />
      </div>

      {/* Users breakdown */}
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-semibold uppercase tracking-widest mb-3">By Year of Study</p>
          <div className="space-y-2">
            {usersByYear.filter(r => r.yearOfStudy !== null).map((r) => {
              const pct = Math.round((r._count.id / totalUsers) * 100);
              const labels: Record<number, string> = { 1: "1st Year", 2: "2nd Year", 3: "3rd Year", 4: "4th Year", 5: "5th Year (M.Tech)" };
              return (
                <div key={r.yearOfStudy}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">{labels[r.yearOfStudy!] ?? `Year ${r.yearOfStudy}`}</span>
                    <span className="text-slate-300 font-semibold">{r._count.id}</span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full">
                    <div className="h-1.5 bg-blue-500 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-semibold uppercase tracking-widest mb-3">By Gender</p>
          <div className="space-y-2">
            {usersByGender.filter(r => r.gender !== null).map((r) => {
              const pct = Math.round((r._count.id / totalUsers) * 100);
              const color = r.gender === "Male" ? "bg-blue-500" : "bg-pink-500";
              return (
                <div key={r.gender}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">{r.gender}</span>
                    <span className="text-slate-300 font-semibold">{r._count.id} ({pct}%)</span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full">
                    <div className={`h-1.5 rounded-full ${color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Listings & Requests ────────────────────── */}
      <SectionTitle>Listings & Requests</SectionTitle>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Active Listings" value={activeListings} sub={`${totalListings} total`} color="text-emerald-400" />
        <StatCard label="Closed Listings" value={totalListings - activeListings} />
        <StatCard label="Pending Requests" value={pendingRequests} sub={`${totalRequests} total`} color={pendingRequests > 0 ? "text-amber-400" : "text-white"} />
        <StatCard label="Accepted Requests" value={acceptedRequests} sub={`${totalRequests - pendingRequests - acceptedRequests} rejected`} color="text-emerald-400" />
      </div>

      {/* ── Chat ──────────────────────────────────── */}
      <SectionTitle>Chat</SectionTitle>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Conversations" value={totalConversations} color="text-sky-400" />
        <StatCard label="Messages Sent" value={totalMessages} color="text-sky-400" />
        <StatCard label="Avg Msgs/Conv" value={totalConversations ? Math.round(totalMessages / totalConversations) : 0} />
        <StatCard label="Blocked Pairs" value={totalBlocks} />
      </div>

      {/* ── Safety ───────────────────────────────── */}
      <SectionTitle>Safety & Moderation</SectionTitle>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="User Reports" value={totalReports} color={totalReports > 0 ? "text-red-400" : "text-white"} />
        <StatCard label="Blocked Accounts" value={blockedUsers} color={blockedUsers > 0 ? "text-red-400" : "text-white"} />
        <StatCard label="Feedback Total" value={totalFeedback} />
        <StatCard label="Open Bug Reports" value={unresolvedFeedback} color={unresolvedFeedback > 0 ? "text-amber-400" : "text-white"} sub={`${bugReports} total bugs`} />
      </div>

      {/* ── Recent Sign-ups ──────────────────────── */}
      <SectionTitle>Recent Sign-ups</SectionTitle>
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-800">
              <th className="text-left px-4 py-2.5 text-xs text-slate-500 font-semibold uppercase tracking-wide">Alias</th>
              <th className="text-left px-4 py-2.5 text-xs text-slate-500 font-semibold uppercase tracking-wide">Email</th>
              <th className="text-left px-4 py-2.5 text-xs text-slate-500 font-semibold uppercase tracking-wide">Year</th>
              <th className="text-left px-4 py-2.5 text-xs text-slate-500 font-semibold uppercase tracking-wide">Gender</th>
              <th className="text-left px-4 py-2.5 text-xs text-slate-500 font-semibold uppercase tracking-wide">CGPA</th>
              <th className="text-left px-4 py-2.5 text-xs text-slate-500 font-semibold uppercase tracking-wide">Joined</th>
            </tr>
          </thead>
          <tbody>
            {recentUsers.map((u, i) => (
              <tr key={i} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                <td className="px-4 py-2.5 text-blue-400 font-mono text-xs">{u.alias}</td>
                <td className="px-4 py-2.5 text-slate-400 text-xs">{u.email}</td>
                <td className="px-4 py-2.5 text-slate-300 text-xs">{u.yearOfStudy ?? "—"}</td>
                <td className="px-4 py-2.5 text-slate-300 text-xs">{u.gender ?? "—"}</td>
                <td className="px-4 py-2.5 text-slate-300 text-xs">{u.cgpa ?? "—"}</td>
                <td className="px-4 py-2.5 text-slate-500 text-xs">
                  {new Date(u.createdAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
  } catch (err: any) {
    console.error("[ADMIN DASHBOARD PRISMA ERROR]", err);
    return (
      <div className="max-w-xl mx-auto mt-16 bg-red-950/80 border border-red-900 rounded-xl p-8 text-center">
        <h1 className="text-2xl font-bold text-red-400 mb-2">Admin Dashboard Error</h1>
        <p className="text-red-300 mb-4">A database error occurred while loading the dashboard. This usually means your production database is missing a table or column, or your DATABASE_URL is not set correctly.</p>
        <pre className="text-xs text-red-300 bg-red-900/60 rounded p-3 overflow-x-auto max-w-full">
          {err?.message || String(err)}
        </pre>
        <p className="text-slate-400 mt-4">Check your Vercel environment variables and run all migrations on your production database.</p>
      </div>
    );
  }
}
