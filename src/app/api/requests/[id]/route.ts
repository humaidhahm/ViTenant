import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { sendEmail, requestAcceptedEmail } from "@/lib/mailer";

interface Params {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let status: string;
  try {
    const body = await req.json();
    status = body.status;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (!["accepted", "rejected"].includes(status)) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  const request = await prisma.joinRequest.findUnique({
    where: { id },
    include: {
      listing: { select: { id: true, title: true, bedsTotal: true, bedsFilled: true } },
      sender: { select: { email: true, alias: true } },
    },
  });

  if (!request) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (request.receiverId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  if (request.status !== "pending") {
    return NextResponse.json({ error: "Request already resolved." }, { status: 409 });
  }

  // If accepting: update beds
  if (status === "accepted") {
    const listing = request.listing;
    if (listing.bedsFilled >= listing.bedsTotal) {
      return NextResponse.json({ error: "No beds available." }, { status: 409 });
    }
    await prisma.listing.update({
      where: { id: listing.id },
      data: { bedsFilled: { increment: 1 } },
    });
    // Create a conversation
    const existingConv = await prisma.conversation.findFirst({
      where: {
        OR: [
          { initiatorId: session.user.id, participantId: request.senderId },
          { initiatorId: request.senderId, participantId: session.user.id },
        ],
      },
    });
    if (!existingConv) {
      await prisma.conversation.create({
        data: {
          initiatorId: session.user.id,
          participantId: request.senderId,
        },
      });
    }
  }

  const updated = await prisma.joinRequest.update({
    where: { id },
    data: { status },
  });

  await createAuditLog({
    userId: session.user.id,
    action: `request_${status}`,
    req,
    metadata: { requestId: id },
  });

  // Email notification to sender on acceptance
  if (status === "accepted" && request.sender?.email) {
    try {
      const owner = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { alias: true },
      });
      const origin = req.headers.get("origin") || process.env.NEXTAUTH_URL || "";
      const { subject, text, html } = requestAcceptedEmail({
        senderAlias: request.sender.alias ?? "there",
        ownerAlias: owner?.alias ?? "the room owner",
        listingTitle: request.listing.title,
        chatUrl: `${origin}/chat`,
      });
      await sendEmail({ to: request.sender.email, subject, text, html });
    } catch (err) {
      console.error("[requests/PATCH] Failed to send acceptance email:", err);
    }
  }

  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const request = await prisma.joinRequest.findUnique({ where: { id } });
  if (!request) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (request.senderId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  if (request.status !== "pending") {
    return NextResponse.json({ error: "Only pending requests can be withdrawn." }, { status: 409 });
  }

  await prisma.joinRequest.delete({ where: { id } });

  await createAuditLog({
    userId: session.user.id,
    action: "request_withdrawn",
    req,
    metadata: { requestId: id },
  });

  return NextResponse.json({ success: true });
}
