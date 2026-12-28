import type { Prisma } from "@prisma/client";

export interface ListingSearchParams {
  q?: string;
  sort?: string;   // "newest" | "beds"
  ac?: string;     // "ac" | "nonac"
  gender?: string; // "ladies" | "mens"
  beds?: string;   // "1" | "2" | "3"
  nri?: string;    // "nri"
  year?: string;   // "1" | "2" | "3" | "4"
  kind?: string;   // "lfr" | "lfrm"
  [key: string]: string | undefined;
}

export function buildListingFilters(sp: ListingSearchParams): {
  andFilters: Prisma.ListingWhereInput[];
  bedsMin: number | undefined;
  sort: string;
} {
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

  return { andFilters, bedsMin, sort };
}

export function applyListingPostFilters<
  T extends { bedsTotal: number; bedsFilled: number }
>(rawListings: T[], bedsMin: number | undefined, sort: string): T[] {
  let listings =
    bedsMin != null
      ? rawListings.filter((l) => l.bedsTotal - l.bedsFilled >= bedsMin)
      : rawListings;

  if (sort === "beds") {
    listings = [...listings].sort(
      (a, b) => b.bedsTotal - b.bedsFilled - (a.bedsTotal - a.bedsFilled)
    );
  }
  return listings;
}

export interface FilterableListing {
  title: string;
  description: string | null;
  roomConfiguration: string;
  listingType: string;
  bedsTotal: number;
  bedsFilled: number;
  owner: { isNri: boolean; yearOfStudy: number | null };
}

/**
 * Client-side equivalent of buildListingFilters + applyListingPostFilters.
 * Used to filter the already-fetched listings instantly without a server round trip.
 */
export function matchesListingFilters(
  listing: FilterableListing,
  sp: ListingSearchParams
): boolean {
  const { q, ac, gender, beds, nri, year, kind } = sp;

  if (q) {
    const needle = q.toLowerCase();
    const haystack = [listing.title, listing.roomConfiguration, listing.description]
      .map((v) => (v || "").toLowerCase())
      .join("\n");
    if (!haystack.includes(needle)) return false;
  }

  if (ac === "ac") {
    if (!(listing.roomConfiguration || "").toLowerCase().startsWith("ac")) return false;
  } else if (ac === "nonac") {
    if (!(listing.roomConfiguration || "").toLowerCase().includes("non-ac")) return false;
  }

  if (gender === "ladies") {
    if (!(listing.roomConfiguration || "").toLowerCase().includes("ladies hostel")) return false;
  } else if (gender === "mens") {
    if (!(listing.roomConfiguration || "").toLowerCase().includes("men's hostel")) return false;
  }

  if (kind === "lfr") {
    if (listing.listingType !== "looking_for_room") return false;
  } else if (kind === "lfrm") {
    if (listing.listingType !== "looking_for_roommate") return false;
  }

  if (beds) {
    const parsedBeds = Number.parseInt(beds, 10);
    if (Number.isFinite(parsedBeds) && listing.bedsTotal - listing.bedsFilled < parsedBeds) {
      return false;
    }
  }

  if (nri === "nri" && !listing.owner?.isNri) return false;

  if (year) {
    const parsedYear = Number.parseInt(year, 10);
    if (Number.isFinite(parsedYear) && listing.owner?.yearOfStudy !== parsedYear) {
      return false;
    }
  }

  return true;
}

export function applyListingFilters<T extends FilterableListing>(
  listings: T[],
  sp: ListingSearchParams
): T[] {
  const filtered = listings.filter((l) => matchesListingFilters(l, sp));
  if (sp.sort === "beds") {
    return [...filtered].sort(
      (a, b) => b.bedsTotal - b.bedsFilled - (a.bedsTotal - a.bedsFilled)
    );
  }
  return filtered;
}

/** Build the next search-params object after applying a filter change. */
export function mergeSearchParams(
  sp: ListingSearchParams,
  updates: Record<string, string | undefined>
): ListingSearchParams {
  const next: ListingSearchParams = { ...sp };
  for (const [k, v] of Object.entries(updates)) {
    if (!v) delete next[k];
    else next[k] = v;
  }
  return next;
}

/** Serialize search params to a "?a=b&..." query string (empty when none). */
export function listingSearchQuery(sp: ListingSearchParams): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (v) params.set(k, v);
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}
