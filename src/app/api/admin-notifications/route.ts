import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET: fetch all active admin notifications
export async function GET() {
  const now = new Date();
  const notifications = await prisma.adminNotification.findMany({
    where: {
      isActive: true,
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: now } },
      ],
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ notifications });
}

// POST: create a new admin notification (admin only)
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.email !== "admin@vitenant.com") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { message, expiresAt } = await req.json();
  if (!message || typeof message !== "string" || message.length < 3) {
    return NextResponse.json({ error: "Message required" }, { status: 400 });
  }
  const notification = await prisma.adminNotification.create({
    data: {
      message,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    },
  });
  return NextResponse.json({ notification });
}
