import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Users — Admin" };

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  const users = await prisma.user.findMany({
    where: q
      ? { OR: [{ alias: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] }
      : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      alias: true,
      email: true,
      gender: true,
      yearOfStudy: true,
      isNri: true,
      cgpa: true,
      isBlocked: true,
      verified: true,
      createdAt: true,
      _count: { select: { listings: true, sentRequests: true } },
    },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Users</h1>
          <p className="text-slate-500 text-sm">{users.length} shown</p>
        </div>
        <form className="flex gap-2">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search alias or email…"
            className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 w-64"
          />
          <button type="submit" className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-xl text-sm text-white transition-colors">
            Search
          </button>
        </form>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-800">
              {["Alias", "Email", "Year", "Gender", "CGPA", "NRI", "Listings", "Requests", "Status", "Joined"].map((h) => (
                <th key={h} className="text-left px-4 py-3 text-xs text-slate-500 font-semibold uppercase tracking-wide whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                <td className="px-4 py-2.5 text-blue-400 font-mono text-xs whitespace-nowrap">{u.alias}</td>
                <td className="px-4 py-2.5 text-slate-400 text-xs">{u.email}</td>
                <td className="px-4 py-2.5 text-slate-300 text-xs text-center">{u.yearOfStudy ?? "—"}</td>
                <td className="px-4 py-2.5 text-slate-300 text-xs">{u.gender ?? "—"}</td>
                <td className="px-4 py-2.5 text-slate-300 text-xs text-center">{u.cgpa ?? "—"}</td>
                <td className="px-4 py-2.5 text-center text-xs">
                  {u.isNri ? <span className="text-amber-400">NRI</span> : <span className="text-slate-600">—</span>}
                </td>
                <td className="px-4 py-2.5 text-slate-300 text-xs text-center">{u._count.listings}</td>
                <td className="px-4 py-2.5 text-slate-300 text-xs text-center">{u._count.sentRequests}</td>
                <td className="px-4 py-2.5 text-xs">
                  {u.isBlocked
                    ? <span className="text-red-400 font-semibold">Blocked</span>
                    : <span className="text-emerald-400">Active</span>}
                </td>
                <td className="px-4 py-2.5 text-slate-500 text-xs whitespace-nowrap">
                  {new Date(u.createdAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
