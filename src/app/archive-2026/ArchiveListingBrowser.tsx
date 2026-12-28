"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Archive, Home, MapPin, Calendar } from "lucide-react";
import { ArchiveDeleteButton } from "@/components/ArchiveDeleteButton";
import { ListingsFiltersMobile, ListingsFiltersSidebar } from "@/components/ListingsFilters";
import { useListingFilterState } from "@/components/useListingFilterState";
import { applyListingFilters, type ListingSearchParams } from "@/lib/listingFilters";

export interface ArchiveListing {
  id: string;
  title: string;
  description: string | null;
  roomConfiguration: string;
  locationDescription: string | null;
  bedsTotal: number;
  bedsFilled: number;
  availableFrom: Date;
  createdAt: Date;
  listingType: string;
  ownerId: string;
  owner: {
    alias: string;
    isNri: boolean;
    cgpa: number | null;
    counsellingRank: number | null;
    yearOfStudy: number | null;
  };
}

export function ArchiveListingBrowser({
  initialSp,
  listings,
  totalCount,
  myId,
}: {
  initialSp: ListingSearchParams;
  listings: ArchiveListing[];
  totalCount: number;
  myId?: string;
}) {
  const [sp, setSp] = useListingFilterState(initialSp);
  const filtered = useMemo(() => applyListingFilters(listings, sp), [listings, sp]);
  const isFiltered = filtered.length !== totalCount;

  return (
    <div className="max-w-7xl mx-auto px-4 pt-6 sm:pt-10 pb-10">
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <Archive className="w-6 h-6 sm:w-7 sm:h-7 text-teal-400 shrink-0" />
          <h1 className="text-2xl sm:text-3xl font-bold text-white">2026 Archive Session</h1>
        </div>
        <p className="text-slate-400 text-sm mt-1">
          {isFiltered
            ? `Showing ${filtered.length} of ${totalCount} rooms from the 2026 counselling session.`
            : `Snapshot of the ${totalCount} rooms posted during the 2026 counselling session.`}
          {myId ? " You can delete your own listings — no other changes are possible here." : ""}
        </p>
      </div>

      {/* Mobile collapsible filters */}
      <ListingsFiltersMobile sp={sp} onChange={setSp} />

      {/* Side-by-side: archive listings left, permanent filters right (desktop) */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <div className="flex-1 min-w-0 w-full">
          {filtered.length === 0 ? (
            <div className="rounded-2xl bg-[#060a18]/60 py-16 px-6 text-center">
              <Home className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400 text-lg">No archived listings match these filters.</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 xl:gap-5">
              {filtered.map((listing) => {
                const bedsAvailable = listing.bedsTotal - listing.bedsFilled;
                const ownerIsNri = listing.owner.isNri;
                const isLookingForRoom = listing.listingType === "looking_for_room";
                const isOwner = !!myId && myId === listing.ownerId;

                return (
                  <div key={listing.id} className="relative h-full">
                    {isOwner && (
                      <div className="absolute top-12 right-5 z-10">
                        <ArchiveDeleteButton listingId={listing.id} />
                      </div>
                    )}
                    <Link
                      href={`/archive-2026/${listing.id}`}
                      className="card group hover:-translate-y-0.5 hover:bg-[#0b1228] transition-all block relative overflow-hidden h-full pb-9"
                    >
                      <div className={`flex items-start justify-between gap-2 flex-wrap ${isOwner ? "mb-6" : "mb-3"}`}>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`badge border ${
                              listing.roomConfiguration.includes("Ladies")
                                ? "bg-pink-950 text-pink-300 border-transparent"
                                : "bg-blue-950 text-blue-300 border-transparent"
                            }`}
                          >
                            {listing.roomConfiguration}
                          </span>
                          {ownerIsNri && (
                            <span className="badge bg-amber-950 text-amber-400 border border-transparent text-[10px]">
                              NRI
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

                      <h2 className="text-white font-semibold text-lg mb-1 line-clamp-2 group-hover:text-blue-300 transition-colors">
                        {listing.title}
                      </h2>

                      <p className="text-slate-400 text-sm mb-3 line-clamp-2">{listing.description}</p>

                      <div className="space-y-1.5 text-sm text-slate-400">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />{" "}
                          {listing.locationDescription?.split(", ").join(" > ")}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 shrink-0" /> Available from{" "}
                          {new Date(listing.availableFrom).toLocaleDateString("en-IN", {
                            timeZone: "Asia/Kolkata",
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
                              {[, "1st", "2nd", "3rd", "4th", "5th"][listing.owner.yearOfStudy] ??
                                `${listing.owner.yearOfStudy}th`}{" "}
                              Year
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

                      <div
                        className={`absolute bottom-0 right-0 rounded-tl-lg rounded-br-xl px-3 py-1 text-[10px] font-semibold ${
                          isLookingForRoom
                            ? "bg-orange-900/60 text-orange-300"
                            : "bg-teal-900/60 text-teal-300"
                        }`}
                      >
                        {isLookingForRoom ? "Needs Room" : "Needs Roommate"}
                      </div>
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Permanent right filter sidebar (desktop) */}
        <ListingsFiltersSidebar sp={sp} onChange={setSp} />
      </div>
    </div>
  );
}
