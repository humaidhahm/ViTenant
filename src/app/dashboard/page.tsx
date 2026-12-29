import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Home, Search, MessageCircle, Check, Bed, Zap } from "lucide-react";
import { CloseListing } from "@/components/CloseListing";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard — ViTenant 2.0",
  description: "Manage your rooms, requests and conversations on ViTenant 2.0.",
};

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  // Force onboarding if profile is incomplete
  if (!session.user.onboardingComplete) redirect("/onboarding");

  const userId = session.user.id;

  // Use `select` on every query to pull only the columns we render
  const [user, pendingRequests, conversations, myAcceptedSlots, myListingsWithTenants, recentListings] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { alias: true, verified: true, isNri: true, gender: true, yearOfStudy: true, branch: true, bio: true, cgpa: true } }),
    prisma.joinRequest.findMany({
      where: { receiverId: userId, status: "pending" },
      select: {
        id: true,
        message: true,
        listing: { select: { title: true } },
        sender: { select: { alias: true } },
      },
    }),
    prisma.conversation.findMany({
      where: { OR: [{ initiatorId: userId }, { participantId: userId }] },
      select: {
        id: true,
        createdAt: true,
        messages: { orderBy: { createdAt: "desc" }, take: 1, select: { content: true, createdAt: true } },
        initiator: { select: { alias: true } },
        participant: { select: { alias: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    // Rooms this user has been accepted into (as a tenant)
    prisma.joinRequest.findMany({
      where: { senderId: userId, status: "accepted", listing: { archivedSession: null } },
      select: {
        id: true,
        listing: {
          select: { id: true, title: true, locationDescription: true, bedsTotal: true, bedsFilled: true, owner: { select: { alias: true } } },
        },
      },
    }),
    // Owner's listings (active + closed) with accepted tenants
    prisma.listing.findMany({
      where: { ownerId: userId, archivedSession: null },
      select: {
        id: true,
        title: true,
        locationDescription: true,
        bedsTotal: true,
        bedsFilled: true,
        isActive: true,
        joinRequests: {
          where: { status: "accepted" },
          select: { id: true, sender: { select: { alias: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    // Recent active listings from other users
    prisma.listing.findMany({
      where: { isActive: true, archivedSession: null, ownerId: { not: userId } },
      select: {
        id: true,
        title: true,
        locationDescription: true,
        roomConfiguration: true,
        bedsTotal: true,
        bedsFilled: true,
        listingType: true,
        owner: { select: { alias: true, isNri: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  const isNewUser =
    myListingsWithTenants.length === 0 && pendingRequests.length === 0 && conversations.length === 0 && myAcceptedSlots.length === 0;

  return (
    <div className="max-w-5xl mx-auto px-4 pt-10">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <div className="w-14 h-14 rounded-full bg-blue-600 flex items-center justify-center text-xl font-bold text-white">
          {user?.alias?.[0] ?? "?"}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">
            Hey, <span className="text-blue-400 font-mono">{user?.alias}</span>
          </h1>
          <p className="text-slate-400 text-sm">Your private campus identity</p>
        </div>
      </div>

      {/* Getting started — only for genuinely new users */}
      {isNewUser && (
        <div className="mb-8 card border-transparent bg-blue-950/20">
          <h2 className="text-lg font-semibold text-white mb-1">Welcome to ViTenant 2.0</h2>
          <p className="text-slate-400 text-sm mb-5">Here is how to get started:</p>
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              { step: "1", icon: <Home className="w-5 h-5" />, title: "Post your room", desc: "List your hostel block, AC preference, and available beds.", href: "/listings/create", cta: "Post a room" },
              { step: "2", icon: <Search className="w-5 h-5" />, title: "Browse rooms", desc: "Find available rooms and send a join request to the owner.", href: "/listings", cta: "Browse" },
              { step: "3", icon: <MessageCircle className="w-5 h-5" />, title: "Chat anonymously", desc: "Once a request is accepted, a private chat opens automatically.", href: "/chat", cta: "Open chat" },
            ].map(({ step, icon, title, desc, href, cta }) => (
              <a key={step} href={href} className="block p-4 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors">
                <div className="text-blue-400 mb-2">{icon}</div>
                <p className="text-xs text-blue-400 font-mono mb-1">Step {step}</p>
                <p className="text-white font-medium text-sm mb-1">{title}</p>
                <p className="text-slate-400 text-xs mb-3">{desc}</p>
                <span className="text-xs text-blue-400 font-medium">{cta} &rarr;</span>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Profile completeness nudge */}
      {(() => {
        const fields = [user?.gender, user?.yearOfStudy, user?.branch, user?.bio, user?.cgpa];
        const filled = fields.filter((f) => f !== null && f !== undefined && f !== "").length;
        const pct = Math.round((filled / fields.length) * 100);
        if (pct >= 100) return null;
        return (
          <div className="mb-6 card border-transparent bg-blue-950/20">
            <div className="flex items-center justify-between mb-2">
              <p className="text-white font-medium text-sm">Complete your profile</p>
              <span className="text-blue-400 text-sm font-bold">{pct}%</span>
            </div>
            <div className="w-full bg-slate-700 rounded-full h-1.5 mb-3">
              <div className="bg-blue-500 h-1.5 rounded-full transition-all" style={{ width: `${pct}%` }} />
            </div>
            <p className="text-slate-400 text-xs mb-3">Add your gender, year, branch, bio, and CGPA so roommates know who they&apos;re connecting with.</p>
            <a href="/profile" className="text-xs text-blue-400 hover:text-blue-300 font-medium">Update profile &rarr;</a>
          </div>
        );
      })()}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="My Rooms" value={myListingsWithTenants.length} />
        <StatCard label="Pending Requests" value={pendingRequests.length} highlight={pendingRequests.length > 0} />
        <StatCard label="Conversations" value={conversations.length} />
        <StatCard label="Status" value={user?.verified ? "Verified" : "Unverified"} verified={user?.verified} />
      </div>

      {/* My accepted room slots (tenant view) */}
      {myAcceptedSlots.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
            <Home className="w-5 h-5 text-blue-400" /> My Room
          </h2>
          <div className="space-y-3">
            {myAcceptedSlots.map((slot) => {
              const l = slot.listing;
              const available = l.bedsTotal - l.bedsFilled;
              return (
                <Link
                  key={slot.id}
                  href={`/listings/${l.id}`}
                  className="flex items-center justify-between p-4 card transition-colors border-transparent bg-green-950/10"
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-green-400" />
                      <span className="text-green-400 text-xs font-semibold">Confirmed slot</span>
                    </div>
                    <p className="text-white font-medium text-sm mt-1">{l.title}</p>
                    <p className="text-slate-400 text-xs mt-0.5">{l.locationDescription?.split(", ").join(" > ")} &middot; Posted by {l.owner.alias}</p>
                  </div>
                  <div className="text-right shrink-0 ml-4">
                    <div className="flex gap-1 justify-end mb-1">
                      {Array.from({ length: l.bedsTotal }).map((_, i) => (
                        <div
                          key={i}
                          className={`w-4 h-4 rounded-sm border ${
                            i < l.bedsFilled
                              ? "bg-green-500 border-transparent"
                              : "bg-slate-700 border-transparent"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-slate-400">{available} of {l.bedsTotal} available</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent Available Rooms */}
      {recentListings.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-blue-400" /> Available Rooms
            </h2>
            <Link href="/listings" className="text-sm text-blue-400 hover:text-blue-300">Browse all &rarr;</Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recentListings.map((l) => {
              const available = l.bedsTotal - l.bedsFilled;
              const isLookingForRoom = l.listingType === "looking_for_room";
              return (
                <Link
                  key={l.id}
                  href={`/listings/${l.id}`}
                  className="card transition-colors p-4 block"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <p className="text-white font-medium text-sm leading-tight line-clamp-2">{l.title}</p>
                    <span className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full ${
                      available > 0 ? "bg-green-900 text-green-300" : "bg-red-900 text-red-300"
                    }`}>
                      {available > 0 ? `${available} free` : "Full"}
                    </span>
                  </div>
                  <p className="text-slate-500 text-xs mb-2">{l.locationDescription?.split(", ").join(" > ")}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                      <Bed className="w-3.5 h-3.5" />
                      <span>{l.roomConfiguration}</span>
                    </div>
                    <span className="text-slate-600 text-xs font-mono">{l.owner.alias}</span>
                  </div>
                  {isLookingForRoom && (
                    <span className="mt-2 inline-block text-[10px] bg-fuchsia-950 border border-transparent text-fuchsia-300 px-1.5 py-0.5 rounded-full">Looking for room</span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* My listings */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">My Rooms</h2>
            <Link href="/listings/create" className="text-sm text-blue-400 hover:text-blue-300">
              + New
            </Link>
          </div>
          {myListingsWithTenants.length === 0 ? (
            <p className="text-slate-500 text-sm">No rooms yet.</p>
          ) : (
            <div className="space-y-3">
              {myListingsWithTenants.map((l) => {
                const available = l.bedsTotal - l.bedsFilled;
                return (
                  <div key={l.id} className="p-3 bg-slate-800 rounded-lg">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <Link href={`/listings/${l.id}`} className="flex-1 min-w-0 hover:opacity-80 transition-opacity">
                        <p className="text-white font-medium text-sm">{l.title}</p>
                      </Link>
                      <div className="flex items-center gap-2 shrink-0">
                        {!l.isActive && (
                          <span className="text-[10px] bg-slate-700 border border-transparent text-slate-400 px-1.5 py-0.5 rounded-full">Closed</span>
                        )}
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          available > 0 ? "bg-green-900 text-green-300" : "bg-red-900 text-red-300"
                        }`}>
                          {available > 0 ? `${available} free` : "Full"}
                        </span>
                        <CloseListing listingId={l.id} isActive={l.isActive} />
                      </div>
                    </div>
                    {/* Slot visualiser */}
                    <div className="flex gap-1 mb-2">
                      {Array.from({ length: l.bedsTotal }).map((_, i) => (
                        <div
                          key={i}
                          className={`w-4 h-4 rounded-sm border ${
                            i < l.bedsFilled
                              ? "bg-blue-500 border-transparent"
                              : "bg-slate-600 border-transparent"
                          }`}
                        />
                      ))}
                    </div>
                    {/* Accepted tenants */}
                    {l.joinRequests.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {l.joinRequests.map((jr) => (
                          <span key={jr.id} className="text-xs bg-blue-950 text-blue-300 border border-transparent px-2 py-0.5 rounded-full font-mono">
                            {jr.sender.alias}
                          </span>
                        ))}
                      </div>
                    )}
                    <p className="text-slate-500 text-xs mt-1">{l.locationDescription?.split(", ").join(" > ")}</p>
                  </div>
                );
              })}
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

function StatCard({ label, value, highlight, verified }: { label: string; value: string | number; highlight?: boolean; verified?: boolean }) {
  return (
    <div className={`card text-center ${highlight ? "border-transparent bg-yellow-950/20" : ""}`}>
      <div className={`text-2xl font-bold flex items-center justify-center gap-1.5 ${highlight ? "text-yellow-400" : "text-white"}`}>
        {verified !== undefined ? (
          verified ? (
            <span className="flex items-center gap-1 text-green-400 text-lg">
              <Check className="w-4 h-4" /> Verified
            </span>
          ) : (
            <span className="text-slate-400 text-lg">Unverified</span>
          )
        ) : (
          value
        )}
      </div>
      <div className="text-xs text-slate-400 mt-1">{label}</div>
    </div>
  );
}
