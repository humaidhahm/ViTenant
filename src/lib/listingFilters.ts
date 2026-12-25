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
