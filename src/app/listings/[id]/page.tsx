import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { notFound } from "next/navigation";
import Link from "next/link";
import { JoinRequestForm } from "@/components/JoinRequestForm";
import { ListingActions } from "@/components/ListingActions";
import { MapPin, Lock, Ban, CheckCircle2, Check, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const listing = await prisma.listing.findUnique({
    where: { id },
    select: { title: true, description: true, locationDescription: true },
  });
  if (!listing) return { title: "Room Not Found — ViTenant 2.0" };
  return {
    title: `${listing.title} — ViTenant 2.0`,
    description: listing.description || `Room at ${listing.locationDescription}`,
  };
}

export default async function ListingDetailPage({ params }: Props) {
  const { id } = await params;
  const session = await getServerSession(authOptions);

  // Fetch listing and current user's NRI status in parallel
  const [listing, meRow] = await Promise.all([
    prisma.listing.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, alias: true, isNri: true, cgpa: true, yearOfStudy: true, bio: true } },
        joinRequests: session?.user
          ? {
              where: { senderId: session.user.id },
              select: { id: true, status: true },
            }
          : false,
      },
    }),
    session?.user?.id
      ? prisma.user.findUnique({ where: { id: session.user.id }, select: { isNri: true, gender: true } })
      : Promise.resolve(null),
  ]);

  if (!listing || !listing.isActive || listing.archivedSession != null) notFound();

  const currentUserIsNri = meRow?.isNri ?? false;
  const currentUserGender = meRow?.gender ?? null;
  const bedsAvailable = listing.bedsTotal - listing.bedsFilled;
  const isOwner = session?.user?.id === listing.owner.id;
  const alreadyRequested = Array.isArray(listing.joinRequests) && listing.joinRequests.some(r => r.status === "pending");
  const alreadyAccepted = Array.isArray(listing.joinRequests) && listing.joinRequests.some(r => r.status === "accepted");
  const nriBlocked = session?.user && currentUserIsNri && !listing.owner.isNri;
  const isMensRoom = listing.roomConfiguration.includes("Men's Hostel");
  const isLadiesRoom = listing.roomConfiguration.includes("Ladies Hostel");
  const genderBlocked = session?.user && !isOwner && (
    (isMensRoom && currentUserGender !== "Male") ||
    (isLadiesRoom && currentUserGender !== "Female")
  );

  // Fetch accepted tenants for owner view
  const acceptedTenants = isOwner
    ? await prisma.joinRequest.findMany({
        where: { listingId: id, status: "accepted" },
        include: { sender: { select: { alias: true } } },
      })
    : [];

  return (
    <div className="max-w-4xl mx-auto px-4 pt-10">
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
                  ? "bg-pink-950 text-pink-300 border-transparent"
                  : "bg-blue-950 text-blue-300 border-transparent"
              }`}>
                {listing.roomConfiguration}
              </span>
              {listing.owner.isNri && (
                <span className="badge bg-amber-950 text-amber-400 border border-transparent text-sm">
                  NRI Student
                </span>
              )}
              <span className={`badge text-sm border ${
                listing.listingType === "looking_for_room"
                  ? "bg-orange-950 text-orange-300 border-transparent"
                  : "bg-teal-950 text-teal-300 border-transparent"
              }`}>
                {listing.listingType === "looking_for_room" ? "Needs Room" : "Needs Roommate"}
              </span>
              <span
                className={`badge text-sm ${
                  bedsAvailable > 0
                    ? "bg-green-950 text-green-300 border border-transparent"
                    : "bg-red-950 text-red-300 border border-transparent"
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
                value={new Date(listing.createdAt).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                })}
              />
            </div>
            <div className="mt-4 pt-4 border-t border-transparent flex items-start gap-2 text-slate-300">
              <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <p>{listing.locationDescription?.split(", ").join(" > ")}</p>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Posted by */}
          <div className="card">
            <p className="text-xs text-slate-500 mb-1">Posted by</p>
            <p className="text-blue-400 font-mono text-lg font-semibold">{listing.owner.alias}</p>
            <div className="flex flex-col gap-0.5 mt-2">
              <div className="flex flex-wrap items-center gap-2">
                {listing.owner.cgpa != null && (
                  <span className="badge bg-violet-950 text-violet-300 border border-transparent text-xs px-2 py-0.5">
                    {listing.owner.cgpa.toFixed(2)} GPA
                  </span>
                )}
                {listing.owner.yearOfStudy != null && (
                  <span className="badge bg-blue-950 text-blue-300 border border-transparent text-xs px-2 py-0.5">
                    {[,"1st","2nd","3rd","4th","5th"][listing.owner.yearOfStudy] ?? `${listing.owner.yearOfStudy}th`} Year
                  </span>
                )}
              </div>
              {listing.owner.bio && (
                <p className="text-slate-500 text-xs italic whitespace-pre-line break-words">&ldquo;{listing.owner.bio}&rdquo;</p>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-2">Identity is private</p>
          </div>

          {/* Actions */}
          {isOwner ? (
            <>
              <ListingActions
                listingId={listing.id}
                bedsTotal={listing.bedsTotal}
                bedsFilled={listing.bedsFilled}
                description={listing.description}
                locationDescription={listing.locationDescription}
                hostelType={
                  listing.roomConfiguration.includes("Men's Hostel") ? "Men's Hostel" :
                  listing.roomConfiguration.includes("Ladies Hostel") ? "Ladies Hostel" : null
                }
                acType={listing.roomConfiguration.includes("Non-AC") ? "Non-AC" : "AC"}
              />
              {/* Slot visualiser for owner */}
              <div className="card">
                <p className="text-xs text-slate-400 font-medium mb-3">Room Slots</p>
                <div className="flex gap-1.5 mb-3">
                  {Array.from({ length: listing.bedsTotal }).map((_, i) => (
                    <div
                      key={i}
                      title={acceptedTenants[i] ? acceptedTenants[i].sender.alias : "Available"}
                      className={`flex-1 h-8 rounded border flex items-center justify-center text-xs font-mono ${
                        i < listing.bedsFilled
                          ? "bg-blue-600 border-transparent text-white"
                          : "bg-slate-800 border-transparent text-slate-500"
                      }`}
                    >
                      {i < listing.bedsFilled ? "●" : "○"}
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-400 mb-2">{bedsAvailable} of {listing.bedsTotal} available</p>
                {acceptedTenants.length > 0 && (
                  <div className="space-y-1 border-t border-transparent pt-2 mt-2">
                    <p className="text-xs text-slate-500 mb-1">Confirmed tenants</p>
                    {acceptedTenants.map((t) => (
                      <div key={t.id} className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                        <span className="text-blue-300 font-mono text-xs">{t.sender.alias}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : session?.user ? (
            <div className="card">
              {nriBlocked ? (
                <div className="text-center py-3">
                  <Lock className="w-8 h-8 text-amber-400 mx-auto mb-2" />
                  <p className="text-amber-400 font-medium text-sm mt-2">NRI Restriction</p>
                  <p className="text-slate-500 text-xs mt-1">
                    NRI students can only join rooms posted by other NRI students.
                  </p>
                </div>
              ) : genderBlocked ? (
                <div className="text-center py-3">
                  <Ban className="w-8 h-8 text-red-400 mx-auto mb-2" />
                  <p className="text-red-400 font-medium text-sm mt-2">
                    {isMensRoom ? "Men's Hostel only" : "Ladies Hostel only"}
                  </p>
                  <p className="text-slate-500 text-xs mt-1">
                    {isMensRoom
                      ? "This room is in a Men's Hostel and is only open to male students."
                      : "This room is in a Ladies Hostel and is only open to female students."}
                  </p>
                </div>
              ) : bedsAvailable > 0 || alreadyAccepted ? (
                alreadyAccepted ? (
                  <div className="text-center py-3">
                    <CheckCircle2 className="w-10 h-10 text-green-400 mx-auto mb-2" />
                    <p className="text-green-400 font-semibold text-sm">You have a confirmed slot!</p>
                    <p className="text-slate-400 text-xs mt-1">You're confirmed in this room.</p>
                    {/* Slot visualiser for tenant */}
                    <div className="flex gap-1 justify-center mt-3">
                      {Array.from({ length: listing.bedsTotal }).map((_, i) => (
                        <div
                          key={i}
                          className={`w-5 h-5 rounded border ${
                            i < listing.bedsFilled
                              ? "bg-green-500 border-transparent"
                              : "bg-slate-700 border-transparent"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-slate-500 mt-2">{bedsAvailable} of {listing.bedsTotal} slots remaining</p>
                  </div>
                ) : alreadyRequested ? (
                  <div className="text-center py-2">
                    <p className="text-yellow-400 font-medium text-sm flex items-center justify-center gap-1.5">
                      <Check className="w-4 h-4" /> Request sent
                    </p>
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
          <div className="bg-slate-800/50 border border-transparent rounded-lg p-4">
            <div className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-green-400 mt-0.5 shrink-0" />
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
