import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { AdminListingsEditor } from "./AdminListingsEditor";

export const metadata = { title: "Admin — Listings" };

export default async function AdminListingsPage() {
  const session = await getServerSession(authOptions);
  const adminEmail = process.env.ADMIN_EMAIL;

  if (!adminEmail || !session?.user?.email || session.user.email !== adminEmail) {
    redirect("/");
  }

  const listings = await prisma.listing.findMany({
    orderBy: { createdAt: "desc" },
    include: { owner: { select: { alias: true, cgpa: true, counsellingRank: true } } },
    where: {}, // all listings including inactive
  });

  // Pass plain objects (dates serialised to strings via JSON)
  const serialised = listings.map((l) => ({
    id: l.id,
    title: l.title,
    description: l.description,
    locationDescription: l.locationDescription,
    roomConfiguration: l.roomConfiguration,
    bedsTotal: l.bedsTotal,
    bedsFilled: l.bedsFilled,
    isActive: l.isActive,
    ownerAlias: l.owner.alias,
    ownerCgpa: l.owner.cgpa,
    ownerCounsellingRank: l.owner.counsellingRank,
    createdAt: l.createdAt.toISOString(),
    listingType: (l as any).listingType ?? "looking_for_roommate",
  }));

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Admin — Listings</h1>
        <p className="text-slate-400 text-sm mt-1">{listings.length} total (including inactive)</p>
      </div>
      <AdminListingsEditor listings={serialised} />
    </div>
  );
}
