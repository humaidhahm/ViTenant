import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { createAuditLog } from "@/lib/audit";

const createSchema = z.object({
  blockName: z.string().min(1).max(120),
  hostelType: z.enum(["Men's Hostel", "Ladies Hostel"]),
  ac: z.enum(["AC", "Non-AC"]),
  bedsTotal: z.number().int().min(1).max(20),
  bedsFilled: z.number().int().min(0).max(20),
  description: z.string().min(20, "Description must be at least 20 characters.").max(1000),
  listingType: z.enum(["looking_for_roommate", "looking_for_room"]).default("looking_for_roommate"),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") ?? undefined;
  const location = searchParams.get("location") ?? undefined;
  const page = parseInt(searchParams.get("page") ?? "1");
  const pageSize = parseInt(searchParams.get("pageSize") ?? "20");
  const skip = (page - 1) * pageSize;

  const start = Date.now();
  const listings = await prisma.listing.findMany({
    where: {
      isActive: true,
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { roomConfiguration: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(location
        ? { locationDescription: { contains: location, mode: "insensitive" } }
        : {}),
    },
    include: { owner: { select: { alias: true } } },
    orderBy: { createdAt: "desc" },
    skip,
    take: pageSize,
  });
  const elapsed = Date.now() - start;
  if (elapsed > 500) {
    console.warn(`[SLOW API] /listings took ${elapsed}ms`);
  }
  return NextResponse.json(listings, {
    headers: {
      "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
    },
  });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.message }, { status: 400 });
  }

  const { blockName, hostelType, ac, description, bedsTotal, bedsFilled, listingType } = parsed.data;

  if (bedsFilled > bedsTotal) {
    return NextResponse.json({ error: "Beds filled cannot exceed total beds." }, { status: 400 });
  }

  // Cap at 3 active listings per user
  const activeCount = await prisma.listing.count({
    where: { ownerId: session.user.id, isActive: true },
  });
  if (activeCount >= 3) {
    return NextResponse.json(
      { error: "You can have at most 3 active listings at a time." },
      { status: 429 }
    );
  }

  const listing = await prisma.listing.create({
    data: {
      ownerId: session.user.id,
      title: listingType === "looking_for_room"
        ? `Looking for Room – ${blockName} (${hostelType})`
        : `${ac} Room – ${blockName} (${hostelType})`,
      description,
      roomConfiguration: `${ac} · ${hostelType}`,
      bedsTotal,
      bedsFilled,
      locationDescription: blockName,
      availableFrom: new Date(),
      listingType,
    } as any,
  });

  await createAuditLog({
    userId: session.user.id,
    action: "create_listing",
    req,
    metadata: { listingId: listing.id },
  });

  return NextResponse.json(listing, { status: 201 });
}
