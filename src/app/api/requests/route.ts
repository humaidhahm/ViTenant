import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkJoinRequestRateLimit, incrementJoinRequestCount } from "@/lib/rateLimit";
import { createAuditLog } from "@/lib/audit";
import { sendEmail, newRequestEmail } from "@/lib/mailer";

export async function GET(req: NextRequest) {
  const start = Date.now();
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const type = url.searchParams.get("type") ?? "received"; // received | sent

  const requests = await prisma.joinRequest.findMany({
    where:
      type === "sent"
        ? { senderId: session.user.id }
        : { receiverId: session.user.id },
    include: {
      listing: { select: { id: true, title: true } },
      sender: { select: { alias: true } },
      receiver: { select: { alias: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const elapsed = Date.now() - start;
  if (elapsed > 500) {
    console.warn(`[SLOW API] /requests took ${elapsed}ms`);
  }
  return NextResponse.json(requests, {
    headers: {
      "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
    },
  });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userId = session.user.id;

  // Rate limit
  const allowed = await checkJoinRequestRateLimit(userId);
  if (!allowed) {
    return NextResponse.json(
      { error: "You've reached the maximum of 5 join requests per day." },
      { status: 429 }
    );
  }

  let listingId: string, receiverId: string, message: string;
  try {
    const body = await req.json();
    listingId = body.listingId;
    receiverId = body.receiverId;
    message = body.message;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!listingId || !receiverId || !message?.trim()) {
    return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
  }

  // Cannot request your own listing
  if (receiverId === userId) {
    return NextResponse.json({ error: "You cannot request to join your own listing." }, { status: 400 });
  }

  // Duplicate check
  const existing = await prisma.joinRequest.findFirst({
    where: { listingId, senderId: userId, status: "pending" },
  });
  if (existing) {
    return NextResponse.json({ error: "You already have a pending request for this listing." }, { status: 409 });
  }

  // Blocked check
  const isBlocked = await prisma.block.findFirst({
    where: { OR: [{ blockerId: receiverId, blockedId: userId }, { blockerId: userId, blockedId: receiverId }] },
  });
  if (isBlocked) {
    return NextResponse.json({ error: "Unable to send request." }, { status: 403 });
  }

  // NRI + gender restrictions
  const [sender, listing] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { isNri: true, gender: true } }),
    prisma.listing.findUnique({
      where: { id: listingId },
      select: { id: true, title: true, roomConfiguration: true, owner: { select: { isNri: true } } },
    }),
  ]);
  if (sender?.isNri && !listing?.owner?.isNri) {
    return NextResponse.json(
      { error: "NRI students can only send join requests to NRI rooms." },
      { status: 403 }
    );
  }

  // Gender restriction: Men's Hostel → Male only, Ladies Hostel → Female only
  if (listing?.roomConfiguration) {
    const isMensRoom = listing.roomConfiguration.includes("Men's Hostel");
    const isLadiesRoom = listing.roomConfiguration.includes("Ladies Hostel");
    if (isMensRoom && sender?.gender !== "Male") {
      return NextResponse.json(
        { error: "Only male students can join Men's Hostel rooms." },
        { status: 403 }
      );
    }
    if (isLadiesRoom && sender?.gender !== "Female") {
      return NextResponse.json(
        { error: "Only female students can join Ladies Hostel rooms." },
        { status: 403 }
      );
    }
  }

  const request = await prisma.joinRequest.create({
    data: { listingId, senderId: userId, receiverId, message: message.trim() },
  });

  await incrementJoinRequestCount(userId);
  await createAuditLog({ userId, action: "send_join_request", req, metadata: { listingId } });

  // Email notification to room owner
  try {
    const [receiver, senderUser] = await Promise.all([
      prisma.user.findUnique({ where: { id: receiverId }, select: { email: true, alias: true } }),
      prisma.user.findUnique({ where: { id: userId }, select: { alias: true } }),
    ]);
    if (receiver?.email && senderUser?.alias && listing?.title) {
      const origin = req.headers.get("origin") || process.env.NEXTAUTH_URL || "";
      const { subject, text, html } = newRequestEmail({
        ownerAlias: receiver.alias ?? "there",
        senderAlias: senderUser.alias,
        listingTitle: listing.title,
        message: message.trim(),
        listingUrl: `${origin}/listings/${listingId}`,
      });
      await sendEmail({ to: receiver.email, subject, text, html });
    }
    } catch (err) {
      console.error("[requests/POST] Failed to send email:", err);
    }

  return NextResponse.json(request, { status: 201 });
}
