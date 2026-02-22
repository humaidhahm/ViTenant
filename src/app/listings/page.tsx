import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Home, Lock, MapPin, Calendar } from "lucide-react";
import ListingsCount from "@/components/ListingsCount";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Browse Rooms — ViTenant",
  description: "Find available rooms and roommates at VIT.",
};

interface SearchParams {
  q?: string;
  location?: string;
}

export default async function ListingsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const session = await getServerSession(authOptions);
  const { q, location } = sp;

  // Fetch NRI status and listings in parallel — use select to minimize data
  const [meRow, listings] = await Promise.all([
    session?.user?.id
      ? prisma.user.findUnique({ where: { id: session.user.id }, select: { isNri: true } })
      : Promise.resolve(null),
    prisma.listing.findMany({
      where: {
        isActive: true,
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: "insensitive" } },
                { roomConfiguration: { contains: q, mode: "insensitive" } },
                { description: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
        ...(location
          ? { locationDescription: { contains: location, mode: "insensitive" } }
          : {}),
      },
      select: {
        id: true,
        title: true,
        description: true,
        roomConfiguration: true,
        locationDescription: true,
        bedsTotal: true,
        bedsFilled: true,
        availableFrom: true,
        createdAt: true,
        owner: { select: { alias: true, isNri: true, cgpa: true, yearOfStudy: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const currentUserIsNri = meRow?.isNri ?? false;

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">Browse Rooms</h1>
          <ListingsCount count={listings.length} />
        </div>
        {session?.user && (
          <Link href="/listings/create" className="btn-primary">
            + Post a Room
          </Link>
        )}
      </div>

      {/* Search bar */}
      <form method="GET" className="flex gap-3 mb-8">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search rooms, configurations…"
          className="input max-w-xs"
        />
        <button type="submit" className="btn-secondary px-5 py-2">
          Search
        </button>
        {q && (
          <Link href="/listings" className="btn-secondary inline-block px-4 py-2 text-sm">
            Clear
          </Link>
        )}
      </form>

      {/* NRI legend if user is logged in */}
      {session?.user && (
        <div className="flex items-center gap-4 mb-6 text-xs text-slate-500">
          {currentUserIsNri && (
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-slate-700 border border-slate-600 inline-block" />
              Greyed = non-NRI listing (you cannot join)
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <span className="badge bg-amber-950 text-amber-400 border border-amber-900 text-[10px] px-1.5 py-0">NRI</span>
            NRI student room
          </span>
        </div>
      )}

      {listings.length === 0 ? (
        <div className="text-center py-20">
          <Home className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400 text-lg">No rooms found.</p>
          {session?.user && (
            <Link href="/listings/create" className="btn-primary mt-4 inline-block">
              Be the first to post!
            </Link>
          )}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {listings.map((listing) => {
            const bedsAvailable = listing.bedsTotal - listing.bedsFilled;
            const ownerIsNri = listing.owner.isNri;

            // NRI users cannot join non-NRI listings — grey them out
            const isLockedForMe =
              session?.user && currentUserIsNri && !ownerIsNri;

            return (
              <div key={listing.id} className="relative">
                {isLockedForMe && (
                  <div className="absolute inset-0 rounded-xl bg-slate-950/60 z-10 flex flex-col items-center justify-center gap-2 pointer-events-none">
                    <Lock className="w-6 h-6 text-slate-400" />
                    <span className="text-xs text-slate-400 font-medium text-center px-4">
                      NRI students can only join NRI listings
                    </span>
                  </div>
                )}
                <Link
                  href={isLockedForMe ? "#" : `/listings/${listing.id}`}
                  className={`card hover:border-slate-700 hover:-translate-y-0.5 transition-all group block ${
                    isLockedForMe ? "opacity-40 cursor-not-allowed pointer-events-none" : ""
                  }`}
                >
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className={`badge border ${
                        listing.roomConfiguration.includes("Ladies")
                          ? "bg-pink-950 text-pink-300 border-pink-900"
                          : "bg-blue-950 text-blue-300 border-blue-900"
                      }`}>
                        {listing.roomConfiguration}
                      </span>
                      {ownerIsNri && (
                        <span className="badge bg-amber-950 text-amber-400 border border-amber-900 text-[10px]">
                          NRI
                        </span>
                      )}
                    </div>
                    <span
                      className={`badge ${
                        bedsAvailable > 0
                          ? "bg-green-950 text-green-300 border border-green-900"
                          : "bg-red-950 text-red-300 border border-red-900"
                      }`}
                    >
                      {bedsAvailable > 0 ? `${bedsAvailable} bed(s) free` : "Full"}
                    </span>
                  </div>

                  <h2 className="text-white font-semibold text-lg mb-1 group-hover:text-blue-300 transition-colors line-clamp-2">
                    {listing.title}
                  </h2>

                  <p className="text-slate-400 text-sm mb-3 line-clamp-2">{listing.description}</p>

                  <div className="space-y-1.5 text-sm text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0" /> {listing.locationDescription}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 shrink-0" /> Available from{" "}
                      {new Date(listing.availableFrom).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-blue-400 font-mono text-sm">{listing.owner.alias}</span>
                      {listing.owner.yearOfStudy != null && (
                        <span className="badge bg-blue-950 text-blue-300 border border-blue-900 text-[10px] px-1.5 py-0">
                          Y{listing.owner.yearOfStudy}
                        </span>
                      )}
                      {listing.owner.cgpa != null && (
                        <span className="badge bg-violet-950 text-violet-300 border border-violet-900 text-[10px] px-1.5 py-0">
                          {listing.owner.cgpa.toFixed(2)} GPA
                        </span>
                      )}
                    </div>
                    <span className="text-slate-500 text-xs whitespace-nowrap">
                      {new Date(listing.createdAt).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true,
                      })}
                    </span>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

