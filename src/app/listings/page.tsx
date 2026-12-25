import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Home, Lock, MapPin, Calendar, PlusCircle, Archive, ArrowRight } from "lucide-react";
import ListingsCount from "@/components/ListingsCount";
import { ListingsFiltersMobile, ListingsFiltersSidebar } from "@/components/ListingsFilters";
import {
  buildListingFilters,
  applyListingPostFilters,
  type ListingSearchParams,
} from "@/lib/listingFilters";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Browse Rooms — ViTenant",
  description: "Find available rooms and roommates at VIT.",
};

export default async function ListingsPage({
  searchParams,
}: {
  searchParams: Promise<ListingSearchParams>;
}) {
  const sp = await searchParams;
  const session = await getServerSession(authOptions);
  const { andFilters, bedsMin, sort } = buildListingFilters(sp);

  const [meRow, rawListings] = await Promise.all([
    session?.user?.id
      ? prisma.user.findUnique({ where: { id: session.user.id }, select: { isNri: true } })
      : Promise.resolve(null),
    prisma.listing.findMany({
      where: {
        isActive: true,
        archivedSession: null,
        ...(andFilters.length > 0 ? { AND: andFilters } : {}),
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
        listingType: true,
        owner: { select: { alias: true, isNri: true, cgpa: true, counsellingRank: true, yearOfStudy: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const currentUserIsNri = meRow?.isNri ?? false;
  const listings = applyListingPostFilters(rawListings, bedsMin, sort);
  const now = Date.now();
  const isEmpty = listings.length === 0;

  return (
    <div className={`max-w-7xl mx-auto px-4 ${isEmpty ? "pt-6 sm:pt-8 pb-2" : "pt-6 sm:pt-10 pb-10"}`}>
      <div className={`flex items-start justify-between gap-4 ${isEmpty ? "mb-4" : "mb-6"}`}>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Browse Rooms</h1>
          <ListingsCount count={listings.length} />
        </div>
        {session && (
          <Link
            href="/listings/create"
            className="sm:hidden flex items-center gap-1.5 bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-sm font-semibold px-3.5 py-2 rounded-xl transition-colors shadow-md shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            Post
          </Link>
        )}
      </div>

      {/* Mobile collapsible filters */}
      <ListingsFiltersMobile sp={sp} basePath="/listings" />

      {/* Side-by-side: listings left, permanent filters right (desktop) */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <div className="flex-1 min-w-0 w-full">
          {/* NRI legend — only shown when listings exist */}
          {!isEmpty && session?.user && (
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mb-5">
              {currentUserIsNri && (
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-slate-700 border border-transparent inline-block" />
                  Greyed = non-NRI listing (you cannot join)
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <span className="badge bg-amber-950 text-amber-400 border border-transparent text-[10px] px-1.5 py-0">NRI</span>
                NRI student room
              </span>
            </div>
          )}

          {isEmpty ? (
            <div className="rounded-2xl bg-[#060a18]/60 py-14 sm:py-20 px-6 text-center">
              <Home className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400 text-lg">No rooms found.</p>
              {session?.user && (
                <Link href="/listings/create" className="btn-primary mt-4 inline-block text-sm px-5 py-2.5">
                  Be the first to post!
                </Link>
              )}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-5">
              {listings.map((listing) => {
                const bedsAvailable = listing.bedsTotal - listing.bedsFilled;
                const ownerIsNri = listing.owner.isNri;
                const isNew = now - new Date(listing.createdAt).getTime() < 60 * 60 * 1000;
                const isLookingForRoom = listing.listingType === "looking_for_room";

                const isLockedForMe =
                  session?.user && currentUserIsNri && !ownerIsNri;

                return (
                  <div key={listing.id} className="relative h-full">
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
                      className={`card hover:-translate-y-0.5 transition-all group block relative overflow-hidden h-full pb-9 ${
                        isLockedForMe ? "opacity-40 cursor-not-allowed pointer-events-none" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`badge border ${
                            listing.roomConfiguration.includes("Ladies")
                              ? "bg-pink-950 text-pink-300 border-transparent"
                              : "bg-blue-950 text-blue-300 border-transparent"
                          }`}>
                            {listing.roomConfiguration}
                          </span>
                          {ownerIsNri && (
                            <span className="badge bg-amber-950 text-amber-400 border border-transparent text-[10px]">
                              NRI
                            </span>
                          )}
                          {isNew && (
                            <span className="badge badge-new text-[10px] px-2 py-0.5">
                              New!
                            </span>
                          )}
                        </div>
                        <span
                          className={`badge shrink-0 ${
                            bedsAvailable > 0
                              ? "bg-green-950 text-green-300 border border-transparent"
                              : "bg-red-950 text-red-300 border border-transparent"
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
                          <MapPin className="w-3.5 h-3.5 shrink-0" /> {listing.locationDescription?.split(", ").join(" > ")}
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

                      <div className="mt-4 pt-4 border-t border-transparent flex flex-wrap items-center justify-between gap-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-blue-400 font-mono text-sm">{listing.owner.alias}</span>
                          {listing.owner.yearOfStudy != null && (
                            <span className="badge bg-blue-950 text-blue-300 border border-transparent text-[10px] px-1.5 py-0">
                              {[,"1st","2nd","3rd","4th","5th"][listing.owner.yearOfStudy] ?? `${listing.owner.yearOfStudy}th`} Year
                            </span>
                          )}
                          {listing.owner.counsellingRank != null ? (
                            <span className="badge bg-fuchsia-950 text-fuchsia-300 border border-transparent text-[10px] px-1.5 py-0">
                              Rank {listing.owner.counsellingRank}
                            </span>
                          ) : listing.owner.cgpa != null ? (
                            <span className="badge bg-violet-950 text-violet-300 border border-transparent text-[10px] px-1.5 py-0">
                              {listing.owner.cgpa.toFixed(2)} GPA
                            </span>
                          ) : null}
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

                      <div className={`absolute bottom-0 right-0 rounded-tl-lg rounded-br-xl px-3 py-1 text-[10px] font-semibold ${
                        isLookingForRoom
                          ? "bg-orange-900/60 text-orange-300"
                          : "bg-teal-900/60 text-teal-300"
                      }`}>
                        {isLookingForRoom ? "Needs Room" : "Needs Roommate"}
                      </div>
                    </Link>
                  </div>
                );
              })}
            </div>
          )}

          {/* Previous year archive link */}
          <div className={`${isEmpty ? "mt-5" : "mt-10"} flex justify-center`}>
            <Link
              href="/archive-2026"
              className="inline-flex items-center gap-2.5 px-4 sm:px-5 py-3 rounded-xl bg-[#060a18] hover:bg-slate-900 border border-transparent text-xs sm:text-sm text-slate-400 hover:text-slate-200 transition-colors group text-center"
            >
              <Archive className="w-4 h-4 text-teal-400 shrink-0" />
              <span>
                Looking for previous year postings? Head on to the{" "}
                <span className="text-teal-400 font-semibold group-hover:text-teal-300">
                  2026 Archive Session
                </span>
              </span>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-teal-400 group-hover:translate-x-0.5 transition-all shrink-0" />
            </Link>
          </div>
        </div>

        {/* Permanent right filter sidebar (desktop) */}
        <ListingsFiltersSidebar sp={sp} basePath="/listings" />
      </div>
    </div>
  );
}
