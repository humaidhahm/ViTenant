import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ListingsBrowser } from "./ListingsBrowser";
import type { ListingSearchParams } from "@/lib/listingFilters";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Browse Rooms — ViTenant 2.0",
  description: "Find available rooms and roommates at VIT.",
};

export default async function ListingsPage({
  searchParams,
}: {
  searchParams: Promise<ListingSearchParams>;
}) {
  const sp = await searchParams;
  const session = await getServerSession(authOptions);

  const [meRow, listings] = await Promise.all([
    session?.user?.id
      ? prisma.user.findUnique({ where: { id: session.user.id }, select: { isNri: true } })
      : Promise.resolve(null),
    prisma.listing.findMany({
      where: {
        isActive: true,
        archivedSession: null,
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

  return (
    <ListingsBrowser
      initialSp={sp}
      listings={listings}
      isLoggedIn={!!session?.user}
      currentUserIsNri={meRow?.isNri ?? false}
    />
  );
}
