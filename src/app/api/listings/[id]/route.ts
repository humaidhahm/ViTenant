import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const listing = await prisma.listing.findUnique({
    where: { id },
    include: { owner: { select: { alias: true } } },
  });
  if (!listing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(listing, {
    headers: {
      // Individual listings can be cached briefly at the edge
      "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
    },
  });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const listing = await prisma.listing.findUnique({ where: { id } });
  const isAdmin = !!process.env.ADMIN_EMAIL && session.user.email === process.env.ADMIN_EMAIL;
  if (!listing || (!isAdmin && listing.ownerId !== session.user.id)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Validate numeric fields if present
  if (body.bedsTotal !== undefined) {
    const n = Number(body.bedsTotal);
    if (!Number.isInteger(n) || n < 1 || n > 20)
      return NextResponse.json({ error: "bedsTotal must be between 1 and 20." }, { status: 400 });
  }
  if (body.bedsFilled !== undefined) {
    const n = Number(body.bedsFilled);
    const total = body.bedsTotal !== undefined ? Number(body.bedsTotal) : listing.bedsTotal;
    if (!Number.isInteger(n) || n < 0 || n > total)
      return NextResponse.json({ error: "bedsFilled cannot exceed bedsTotal." }, { status: 400 });
  }
  if (body.description !== undefined && String(body.description).length > 1000)
    return NextResponse.json({ error: "Description too long." }, { status: 400 });

  const updated = await prisma.listing.update({
    where: { id },
    data: {
      ...(body.isActive !== undefined && { isActive: body.isActive }),
      ...(body.bedsFilled !== undefined && { bedsFilled: Number(body.bedsFilled) }),
      ...(body.bedsTotal !== undefined && { bedsTotal: Number(body.bedsTotal) }),
      ...(body.title !== undefined && { title: String(body.title).slice(0, 200) }),
      ...(body.description !== undefined && { description: String(body.description) }),
      ...(body.locationDescription !== undefined && { locationDescription: String(body.locationDescription).slice(0, 200) }),
      ...(body.listingType !== undefined && ["looking_for_roommate", "looking_for_room"].includes(body.listingType) && { listingType: body.listingType }),
    },
  });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const listing = await prisma.listing.findUnique({ where: { id } });
  if (!listing || listing.ownerId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.listing.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
