import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function isMissingAdminNotificationTable(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.includes("AdminNotification") && msg.includes("does not exist");
}

// GET: fetch all active admin notifications
export async function GET() {
  const now = new Date();
  try {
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
    return NextResponse.json({ notifications }, {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
    });
  } catch (err) {
    if (isMissingAdminNotificationTable(err)) {
      console.warn("[admin-notifications/GET] AdminNotification table missing. Returning empty list.");
      return NextResponse.json({ notifications: [] });
    }
    throw err;
  }
}

// POST: create a new admin notification (admin only)
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.email !== process.env.ADMIN_EMAIL) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { message, expiresAt } = await req.json();
  if (!message || typeof message !== "string" || message.length < 3) {
    return NextResponse.json({ error: "Message required" }, { status: 400 });
  }
  try {
    const notification = await prisma.adminNotification.create({
      data: {
        message,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      },
    });
    return NextResponse.json({ notification });
  } catch (err) {
    if (isMissingAdminNotificationTable(err)) {
      return NextResponse.json(
        { error: "Admin notifications table is not initialized yet." },
        { status: 503 }
      );
    }
    throw err;
  }
}
