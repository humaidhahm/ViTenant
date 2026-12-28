import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ArchiveListingBrowser } from "./ArchiveListingBrowser";
import type { ListingSearchParams } from "@/lib/listingFilters";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "2026 Archive Session — ViTenant 2.0",
  description: "Archive of rooms posted during the 2026 VIT hostel counselling session.",
};

export default async function ArchiveSessionPage({
  searchParams,
}: {
  searchParams: Promise<ListingSearchParams>;
}) {
  const sp = await searchParams;

  const [session, listings] = await Promise.all([
    getServerSession(authOptions),
    prisma.listing.findMany({
      where: {
        isActive: true,
        archivedSession: "2026",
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
        ownerId: true,
        owner: {
          select: {
            alias: true,
            isNri: true,
            cgpa: true,
            counsellingRank: true,
            yearOfStudy: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <ArchiveListingBrowser
      initialSp={sp}
      listings={listings}
      totalCount={listings.length}
      myId={session?.user?.id}
    />
  );
}
