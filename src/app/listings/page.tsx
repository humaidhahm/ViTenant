import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Home, Lock, MapPin, Calendar, PlusCircle, Archive, ArrowRight } from "lucide-react";
import ListingsCount from "@/components/ListingsCount";
import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";

export const metadata: Metadata = {
  title: "Browse Rooms — ViTenant",
  description: "Find available rooms and roommates at VIT.",
};

interface SearchParams {
  q?: string;
  sort?: string;   // "newest" | "beds"
  ac?: string;     // "ac" | "nonac"
  gender?: string; // "ladies" | "mens"
  beds?: string;   // "1" | "2"
  nri?: string;    // "nri" = NRI listings only
  year?: string;   // "1" | "2" | "3" | "4"
  kind?: string;   // "lfr" | "lfrm"
  [key: string]: string | undefined;
}

// Build a URL that toggles a single filter param (click same = remove it)
function pill(
  sp: Record<string, string | undefined>,
  key: string,
  value: string,
): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (v && k !== key) params.set(k, v);
  }
  if (sp[key] !== value) params.set(key, value);
  const qs = params.toString();
  return `/listings${qs ? `?${qs}` : ""}`;
}

export default async function ListingsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const session = await getServerSession(authOptions);
  const { q, sort = "newest", ac, gender, beds, nri, year, kind } = sp;

  const parsedBeds = beds ? Number.parseInt(beds, 10) : NaN;
  const bedsMin = Number.isFinite(parsedBeds) ? parsedBeds : undefined;

  const ownerFilter: Prisma.UserWhereInput = {};
  if (nri === "nri") ownerFilter.isNri = true;
  if (year) {
    const parsedYear = Number.parseInt(year, 10);
    if (Number.isFinite(parsedYear)) ownerFilter.yearOfStudy = parsedYear;
  }

  const andFilters: Prisma.ListingWhereInput[] = [];

  if (q) {
    andFilters.push({
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { roomConfiguration: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ],
    });
  }

  if (ac === "ac") {
    andFilters.push({ roomConfiguration: { startsWith: "AC", mode: "insensitive" } });
  } else if (ac === "nonac") {
    andFilters.push({ roomConfiguration: { contains: "Non-AC", mode: "insensitive" } });
  }

  if (gender === "ladies") {
    andFilters.push({ roomConfiguration: { contains: "Ladies Hostel", mode: "insensitive" } });
  } else if (gender === "mens") {
    andFilters.push({ roomConfiguration: { contains: "Men's Hostel", mode: "insensitive" } });
  }

  if (kind === "lfr") {
    andFilters.push({ listingType: "looking_for_room" });
  } else if (kind === "lfrm") {
    andFilters.push({ listingType: "looking_for_roommate" });
  }

  if (Object.keys(ownerFilter).length > 0) {
    andFilters.push({ owner: ownerFilter });
  }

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
      orderBy:
        { createdAt: "desc" },
    }),
  ]);

  const currentUserIsNri = meRow?.isNri ?? false;

  // In-memory: filter by beds available, then sort by beds if requested
  let listings = bedsMin != null
    ? rawListings.filter((l) => l.bedsTotal - l.bedsFilled >= bedsMin)
    : rawListings;

  if (sort === "beds") {
    listings = [...listings].sort(
      (a, b) => (b.bedsTotal - b.bedsFilled) - (a.bedsTotal - a.bedsFilled),
    );
  }

  const now = Date.now();

  // Sort pill helper
  const sortPillClass = (val: string) =>
    `text-xs px-3 py-1.5 rounded-lg font-medium border transition-all ${
      sort === val
        ? "bg-blue-600 border-transparent text-white"
        : "bg-slate-800 border-transparent text-slate-300"
    }`;
  const filterPillClass = (key: string, val: string, activeColor = "bg-blue-600 border-transparent") =>
    `text-xs px-3 py-1.5 rounded-lg font-medium border transition-all ${
      sp[key as keyof typeof sp] === val
        ? `${activeColor} text-white`
        : "bg-slate-800 border-transparent text-slate-300"
    }`;

  const isEmpty = listings.length === 0;

  return (
    <div className={`max-w-6xl mx-auto px-4 ${isEmpty ? "pt-4 sm:pt-7 pb-0" : "pt-8 sm:pt-12 pb-10"}`}>
      <div className={`flex items-center justify-between ${isEmpty ? "mb-3" : "mb-8"}`}>
        <div>
          <h1 className="text-3xl font-bold text-white">Browse Rooms</h1>
          <ListingsCount count={listings.length} />
        </div>
        {session && (
          <Link
            href="/listings/create"
            className="sm:hidden flex items-center gap-1.5 bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-sm font-semibold px-3.5 py-2 rounded-xl transition-colors shadow-md"
          >
            <PlusCircle className="w-4 h-4" />
            Post
          </Link>
        )}
      </div>



      {/* Sort + Filter bar */}
      <div className={`flex flex-wrap items-center ${isEmpty ? "gap-2.5 mb-2" : "gap-3 mb-7"}`}>
        {/* Sort */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider mr-1">Sort</span>
          <Link href={pill(sp, "sort", "newest")} className={sortPillClass("newest")}>Newest</Link>
          <Link href={pill(sp, "sort", "beds")}   className={sortPillClass("beds")}>Most Beds Free</Link>
        </div>

        <div className="w-px h-5 bg-slate-700 hidden sm:block" />

        {/* AC filter */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider mr-1">Type</span>
          <Link href={pill(sp, "ac", "ac")}    className={filterPillClass("ac", "ac")}>AC</Link>
          <Link href={pill(sp, "ac", "nonac")} className={filterPillClass("ac", "nonac")}>Non-AC</Link>
        </div>

        <div className="w-px h-5 bg-slate-700 hidden sm:block" />

        {/* Hostel gender filter */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider mr-1">Hostel</span>
          <Link href={pill(sp, "gender", "ladies")} className={filterPillClass("gender", "ladies", "bg-pink-600 border-transparent")}>Ladies</Link>
          <Link href={pill(sp, "gender", "mens")}   className={filterPillClass("gender", "mens",   "bg-blue-600 border-transparent")}>Men&apos;s</Link>
        </div>

        <div className="w-px h-5 bg-slate-700 hidden sm:block" />

        {/* Beds filter */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider mr-1">Beds free</span>
          <Link href={pill(sp, "beds", "1")} className={filterPillClass("beds", "1")}>1+</Link>
          <Link href={pill(sp, "beds", "2")} className={filterPillClass("beds", "2")}>2+</Link>
          <Link href={pill(sp, "beds", "3")} className={filterPillClass("beds", "3")}>3+</Link>
        </div>

        <div className="w-px h-5 bg-slate-700 hidden sm:block" />

        {/* NRI filter */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider mr-1">Category</span>
          <Link href={pill(sp, "nri", "nri")} className={filterPillClass("nri", "nri", "bg-amber-600 border-transparent")}>NRI Only</Link>
        </div>

        <div className="w-px h-5 bg-slate-700 hidden sm:block" />

        {/* Listing kind filter */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider mr-1">Intent</span>
          <Link href={pill(sp, "kind", "lfrm")} className={filterPillClass("kind", "lfrm", "bg-teal-600 border-transparent")}>Needs Roommate</Link>
          <Link href={pill(sp, "kind", "lfr")} className={filterPillClass("kind", "lfr", "bg-orange-600 border-transparent")}>Needs Room</Link>
        </div>

        <div className="w-px h-5 bg-slate-700 hidden sm:block" />

        {/* Year filter */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider mr-1">Year</span>
          <Link href={pill(sp, "year", "1")} className={filterPillClass("year", "1")}>1st</Link>
          <Link href={pill(sp, "year", "2")} className={filterPillClass("year", "2")}>2nd</Link>
          <Link href={pill(sp, "year", "3")} className={filterPillClass("year", "3")}>3rd</Link>
          <Link href={pill(sp, "year", "4")} className={filterPillClass("year", "4")}>4th</Link>
        </div>
      </div>

      {/* NRI legend if user is logged in */}
      {session?.user && (
        <div className={`flex items-center gap-4 text-xs text-slate-500 ${isEmpty ? "mb-2" : "mb-6"}`}>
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
        <div className="text-center py-4 sm:py-5">
          <Home className="w-11 h-11 text-slate-600 mx-auto mb-2" />
          <p className="text-slate-400 text-base">No rooms found.</p>
          {session?.user && (
            <Link href="/listings/create" className="btn-primary mt-2.5 inline-block text-sm px-4 py-2">
              Be the first to post!
            </Link>
          )}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {listings.map((listing) => {
            const bedsAvailable = listing.bedsTotal - listing.bedsFilled;
            const ownerIsNri = listing.owner.isNri;
            const isNew = now - new Date(listing.createdAt).getTime() < 60 * 60 * 1000;
            const isLookingForRoom = listing.listingType === "looking_for_room";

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
                  className={`card hover:-translate-y-0.5 transition-all group block relative overflow-hidden ${
                    isLockedForMe ? "opacity-40 cursor-not-allowed pointer-events-none" : ""
                  }`}
                >
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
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
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-2">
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
                      {/* Bio intentionally not shown in panel view */}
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

                  {/* Listing type — bottom-right corner pill */}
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
      <div className={`${isEmpty ? "mt-2" : "mt-12"} flex justify-center`}>
        <Link
          href="/archive-2026"
          className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-[#060a18] hover:bg-slate-900 border border-transparent text-sm text-slate-400 hover:text-slate-200 transition-colors group"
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
  );
}
