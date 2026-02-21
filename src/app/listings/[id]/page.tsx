import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { notFound } from "next/navigation";
import Link from "next/link";
import { JoinRequestForm } from "@/components/JoinRequestForm";
import { ListingActions } from "@/components/ListingActions";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function ListingDetailPage({ params }: Props) {
  const { id } = await params;
  const session = await getServerSession(authOptions);

  // Fetch listing and current user's NRI status in parallel
  const [listing, meRow] = await Promise.all([
    prisma.listing.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, alias: true, isNri: true } },
        joinRequests: session?.user
          ? { where: { senderId: session.user.id } }
          : false,
      },
    }),
    session?.user?.id
      ? prisma.user.findUnique({ where: { id: session.user.id }, select: { isNri: true } })
      : Promise.resolve(null),
  ]);

  if (!listing || !listing.isActive) notFound();

  const currentUserIsNri = meRow?.isNri ?? false;
  const bedsAvailable = listing.bedsTotal - listing.bedsFilled;
  const isOwner = session?.user?.id === listing.owner.id;
  const alreadyRequested = Array.isArray(listing.joinRequests) && listing.joinRequests.length > 0;
  // NRI users cannot join non-NRI listings
  const nriBlocked = session?.user && currentUserIsNri && !listing.owner.isNri;

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      {/* Breadcrumb */}
      <div className="text-sm text-slate-500 mb-6">
        <Link href="/listings" className="hover:text-slate-300">Rooms</Link>
        <span className="mx-2">›</span>
        <span className="text-slate-300">{listing.title}</span>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="md:col-span-2 space-y-6">
          <div className="card">
            <div className="flex flex-wrap gap-2 mb-4">
              <span className={`badge text-sm border ${
                listing.roomConfiguration.includes("Ladies")
                  ? "bg-pink-950 text-pink-300 border-pink-900"
                  : "bg-blue-950 text-blue-300 border-blue-900"
              }`}>
                {listing.roomConfiguration}
              </span>
              {listing.owner.isNri && (
                <span className="badge bg-amber-950 text-amber-400 border border-amber-900 text-sm">
                  NRI Student
                </span>
              )}
              <span
                className={`badge text-sm ${
                  bedsAvailable > 0
                    ? "bg-green-950 text-green-300 border border-green-900"
                    : "bg-red-950 text-red-300 border border-red-900"
                }`}
              >
                {bedsAvailable > 0 ? `${bedsAvailable} bed(s) available` : "Fully occupied"}
              </span>
            </div>

            <h1 className="text-2xl font-bold text-white mb-4">{listing.title}</h1>

            {listing.description && (
              <div className="prose prose-invert prose-sm max-w-none">
                <p className="text-slate-300 whitespace-pre-wrap">{listing.description}</p>
              </div>
            )}
          </div>

          {/* Details + Location merged */}
          <div className="card">
            <h2 className="text-lg font-semibold text-white mb-4">Room Details</h2>
            <div className="grid grid-cols-2 gap-4">
              <Detail label="Room Type" value={listing.roomConfiguration} />
              <Detail label="Total Beds" value={String(listing.bedsTotal)} />
              <Detail label="Beds Filled" value={String(listing.bedsFilled)} />
              <Detail
                label="Available Beds"
                value={String(bedsAvailable)}
                highlight={bedsAvailable > 0}
              />
              <Detail
                label="Available From"
                value={new Date(listing.availableFrom).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              />
              <Detail
                label="Posted On"
                value={new Date(listing.createdAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              />
            </div>
            <div className="mt-4 pt-4 border-t border-slate-800 flex items-start gap-2 text-slate-300">
              <span className="text-xl mt-0.5">📍</span>
              <p>{listing.locationDescription}</p>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Posted by */}
          <div className="card">
            <p className="text-xs text-slate-500 mb-1">Posted by</p>
            <p className="text-blue-400 font-mono text-lg font-semibold">{listing.owner.alias}</p>
            <p className="text-xs text-slate-500 mt-2">Identity is private</p>
          </div>

          {/* Actions */}
          {isOwner ? (
            <ListingActions
              listingId={listing.id}
              bedsTotal={listing.bedsTotal}
              bedsFilled={listing.bedsFilled}
              description={listing.description}
            />
          ) : session?.user ? (
            <div className="card">
              {nriBlocked ? (
                <div className="text-center py-3">
                  <span className="text-2xl">🔒</span>
                  <p className="text-amber-400 font-medium text-sm mt-2">NRI Restriction</p>
                  <p className="text-slate-500 text-xs mt-1">
                    NRI students can only join rooms posted by other NRI students.
                  </p>
                </div>
              ) : bedsAvailable > 0 ? (
                alreadyRequested ? (
                  <div className="text-center py-2">
                    <p className="text-yellow-400 font-medium text-sm">✓ Request sent</p>
                    <p className="text-slate-500 text-xs mt-1">Waiting for owner response</p>
                  </div>
                ) : (
                  <JoinRequestForm listingId={listing.id} receiverId={listing.owner.id} />
                )
              ) : (
                <p className="text-red-400 text-sm text-center py-2">This room is fully occupied.</p>
              )}
            </div>
          ) : (
            <div className="card text-center">
              <p className="text-slate-400 text-sm mb-3">Sign in to request joining</p>
              <Link href="/login" className="btn-primary w-full py-2 text-sm">
                Sign in
              </Link>
            </div>
          )}

          {/* Privacy notice */}
          <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <span className="text-green-400">🔒</span>
              <div>
                <p className="text-xs font-medium text-slate-300">Privacy Protected</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  No real names, photos, or contact details are ever shown.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Detail({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div>
      <p className="text-xs text-slate-500 mb-0.5">{label}</p>
      <p className={`font-medium ${highlight ? "text-green-400" : "text-white"}`}>{value}</p>
    </div>
  );
}
