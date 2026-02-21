import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  // Force onboarding if profile is incomplete
  if (!session.user.onboardingComplete) redirect("/onboarding");

  const userId = session.user.id;

  const [user, myListings, pendingRequests, conversations] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { alias: true, verified: true, isNri: true } }),
    prisma.listing.findMany({
      where: { ownerId: userId, isActive: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.joinRequest.findMany({
      where: { receiverId: userId, status: "pending" },
      include: { listing: true, sender: { select: { alias: true } } },
    }),
    prisma.conversation.findMany({
      where: { OR: [{ initiatorId: userId }, { participantId: userId }] },
      include: {
        messages: { orderBy: { createdAt: "desc" }, take: 1 },
        initiator: { select: { alias: true } },
        participant: { select: { alias: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  const isNewUser =
    myListings.length === 0 && pendingRequests.length === 0 && conversations.length === 0;

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <div className="w-14 h-14 rounded-full bg-blue-600 flex items-center justify-center text-xl font-bold text-white">
          {user?.alias?.[0] ?? "?"}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">
            Hey, <span className="text-blue-400 font-mono">{user?.alias}</span> 👋
          </h1>
          <p className="text-slate-400 text-sm">Your private campus identity</p>
        </div>
      </div>

      {/* Getting started — only for genuinely new users */}
      {isNewUser && (
        <div className="mb-8 card border-blue-800 bg-blue-950/20">
          <h2 className="text-lg font-semibold text-white mb-1">Welcome to ViTenant 🎉</h2>
          <p className="text-slate-400 text-sm mb-5">Here's how to get started:</p>
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              { step: "1", icon: "🏠", title: "Post your room", desc: "List your hostel block, AC preference, and available beds.", href: "/listings/create", cta: "Post a room" },
              { step: "2", icon: "🔍", title: "Browse rooms", desc: "Find available rooms and send a join request to the owner.", href: "/listings", cta: "Browse" },
              { step: "3", icon: "💬", title: "Chat anonymously", desc: "Once a request is accepted, a private chat opens automatically.", href: "/chat", cta: "Open chat" },
            ].map(({ step, icon, title, desc, href, cta }) => (
              <a key={step} href={href} className="block p-4 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors">
                <div className="text-2xl mb-2">{icon}</div>
                <p className="text-xs text-blue-400 font-mono mb-1">Step {step}</p>
                <p className="text-white font-medium text-sm mb-1">{title}</p>
                <p className="text-slate-400 text-xs mb-3">{desc}</p>
                <span className="text-xs text-blue-400 font-medium">{cta} →</span>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="My Rooms" value={myListings.length} />
        <StatCard label="Pending Requests" value={pendingRequests.length} highlight={pendingRequests.length > 0} />
        <StatCard label="Conversations" value={conversations.length} />
        <StatCard label="Status" value={user?.verified ? "✓ Verified" : "Unverified"} />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* My listings */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">My Rooms</h2>
            <Link href="/listings/create" className="text-sm text-blue-400 hover:text-blue-300">
              + New
            </Link>
          </div>
          {myListings.length === 0 ? (
            <p className="text-slate-500 text-sm">No rooms yet.</p>
          ) : (
            <div className="space-y-3">
              {myListings.map((l) => (
                <Link
                  key={l.id}
                  href={`/listings/${l.id}`}
                  className="block p-3 bg-slate-800 rounded-lg hover:bg-slate-700 transition-colors"
                >
                  <p className="text-white font-medium text-sm">{l.title}</p>
                  <p className="text-slate-400 text-xs mt-0.5">
                    {l.bedsTotal - l.bedsFilled} bed(s) available · {l.locationDescription}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Pending requests */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Pending Join Requests</h2>
            <Link href="/requests" className="text-sm text-blue-400 hover:text-blue-300">
              View all
            </Link>
          </div>
          {pendingRequests.length === 0 ? (
            <p className="text-slate-500 text-sm">No pending requests.</p>
          ) : (
            <div className="space-y-3">
              {pendingRequests.slice(0, 4).map((r) => (
                <div key={r.id} className="p-3 bg-slate-800 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-blue-400 font-mono text-sm">{r.sender.alias}</span>
                    <span className="text-xs text-slate-500">{r.listing.title}</span>
                  </div>
                  <p className="text-slate-300 text-xs mt-1 truncate">{r.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, highlight }: { label: string; value: string | number; highlight?: boolean }) {
  return (
    <div className={`card text-center ${highlight ? "border-yellow-800 bg-yellow-950/20" : ""}`}>
      <div className={`text-2xl font-bold ${highlight ? "text-yellow-400" : "text-white"}`}>
        {value}
      </div>
      <div className="text-xs text-slate-400 mt-1">{label}</div>
    </div>
  );
}
