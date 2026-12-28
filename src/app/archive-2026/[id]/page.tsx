import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { notFound } from "next/navigation";
import Link from "next/link";
import { MapPin, Archive } from "lucide-react";
import { ArchiveDeleteButton } from "@/components/ArchiveDeleteButton";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const listing = await prisma.listing.findUnique({
    where: { id },
    select: { title: true, description: true, locationDescription: true },
  });
  if (!listing) return { title: "Archived Room Not Found — ViTenant 2.0" };
  return {
    title: `${listing.title} (2026 Archive) — ViTenant 2.0`,
    description: listing.description || `Archived room at ${listing.locationDescription}`,
  };
}

export default async function ArchivedListingDetailPage({ params }: Props) {
  const { id } = await params;
  const [session, listing] = await Promise.all([
    getServerSession(authOptions),
    prisma.listing.findUnique({
      where: { id },
      include: {
        owner: {
          select: {
            id: true,
            alias: true,
            isNri: true,
            cgpa: true,
            counsellingRank: true,
            yearOfStudy: true,
            bio: true,
          },
        },
      },
    }),
  ]);

  if (!listing || !listing.isActive || listing.archivedSession !== "2026") {
    notFound();
  }

  const bedsAvailable = listing.bedsTotal - listing.bedsFilled;
  const isOwner = !!session?.user?.id && session.user.id === listing.owner.id;

  return (
    <div className="max-w-4xl mx-auto px-4 pt-8 sm:pt-12 pb-10">
      {/* Breadcrumb */}
      <div className="text-sm text-slate-500 mb-6 flex items-center flex-wrap gap-y-1">
        <Link href="/archive-2026" className="hover:text-slate-300">
          2026 Archive Session
        </Link>
        <span className="mx-2">›</span>
        <span className="text-slate-300">{listing.title}</span>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="md:col-span-2 space-y-6">
          <div className="card">
            <div className="flex flex-wrap gap-2 mb-4">
              <span
                className={`badge text-sm border ${
                  listing.roomConfiguration.includes("Ladies")
                    ? "bg-pink-950 text-pink-300 border-transparent"
                    : "bg-blue-950 text-blue-300 border-transparent"
                }`}
              >
                {listing.roomConfiguration}
              </span>
              {listing.owner.isNri && (
                <span className="badge bg-amber-950 text-amber-400 border border-transparent text-sm">
                  NRI Student
                </span>
              )}
              <span
                className={`badge text-sm border ${
                  listing.listingType === "looking_for_room"
                    ? "bg-orange-950 text-orange-300 border-transparent"
                    : "bg-teal-950 text-teal-300 border-transparent"
                }`}
              >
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
              <span className="badge bg-slate-800 text-slate-300 border border-transparent text-sm">
                2026 Archive
              </span>
            </div>

            <h1 className="text-2xl font-bold text-white mb-4">{listing.title}</h1>

            {listing.description && (
              <div className="prose prose-invert prose-sm max-w-none">
                <p className="text-slate-300 whitespace-pre-wrap">{listing.description}</p>
              </div>
            )}
          </div>

          {/* Details + Location */}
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
          <div className="card">
            <p className="text-xs text-slate-500 mb-1">Posted by</p>
            <p className="text-blue-400 font-mono text-lg font-semibold">{listing.owner.alias}</p>
            <div className="flex flex-col gap-1 mt-2">
              <div className="flex flex-wrap items-center gap-2">
                {listing.owner.counsellingRank != null ? (
                  <span className="badge bg-fuchsia-950 text-fuchsia-300 border border-transparent text-xs px-2 py-0.5">
                    Rank {listing.owner.counsellingRank}
                  </span>
                ) : listing.owner.cgpa != null ? (
                  <span className="badge bg-violet-950 text-violet-300 border border-transparent text-xs px-2 py-0.5">
                    {listing.owner.cgpa.toFixed(2)} GPA
                  </span>
                ) : null}
                {listing.owner.yearOfStudy != null && (
                  <span className="badge bg-blue-950 text-blue-300 border border-transparent text-xs px-2 py-0.5">
                    {[, "1st", "2nd", "3rd", "4th", "5th"][listing.owner.yearOfStudy] ??
                      `${listing.owner.yearOfStudy}th`}{" "}
                    Year
                  </span>
                )}
              </div>
              {listing.owner.bio && (
                <p className="text-slate-500 text-xs italic whitespace-pre-line break-words mt-1">
                  &ldquo;{listing.owner.bio}&rdquo;
                </p>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-2">Identity is private</p>
          </div>

          {isOwner && (
            <div className="card space-y-3">
              <p className="text-xs text-slate-400">
                You own this archived listing. Only deletion is available here.
              </p>
              <ArchiveDeleteButton listingId={listing.id} redirectTo="/archive-2026" fullWidth />
            </div>
          )}

          <div className="bg-slate-800/50 border border-transparent rounded-lg p-4">
            <div className="flex items-start gap-2">
              <Archive className="w-4 h-4 text-teal-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-medium text-slate-300">Read-Only Archive</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  This listing is from the 2026 counselling session and is no longer accepting requests.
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
