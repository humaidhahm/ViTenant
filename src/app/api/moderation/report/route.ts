import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";

const REPORT_THRESHOLD = 5;

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let reportedId: string, reason: string;
  try {
    const body = await req.json();
    reportedId = body.reportedId;
    reason = body.reason;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (!reportedId || !reason?.trim()) {
    return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
  }
  if (reportedId === session.user.id) {
    return NextResponse.json({ error: "Cannot report yourself." }, { status: 400 });
  }

  // Duplicate report
  const existing = await prisma.report.findFirst({
    where: { reporterId: session.user.id, reportedId, resolved: false },
  });
  if (existing) {
    return NextResponse.json({ error: "Already reported." }, { status: 409 });
  }

  await prisma.report.create({
    data: { reporterId: session.user.id, reportedId, reason: reason.trim() },
  });

  // Auto-ban after threshold
  const reportCount = await prisma.report.count({
    where: { reportedId, resolved: false },
  });
  if (reportCount >= REPORT_THRESHOLD) {
    const reported = await prisma.user.update({
      where: { id: reportedId },
      data: { isBlocked: true },
      select: { alias: true, email: true },
    });
    await createAuditLog({
      userId: reportedId,
      action: "auto_ban",
      req,
      metadata: { reason: "report_threshold_reached", count: reportCount },
    });
    // Notify admin about the auto-ban
    try {
      await prisma.adminNotification.create({
        data: {
          message: `Auto-banned user ${reported.alias ?? reported.email ?? reportedId} (${reportCount} reports)`,
        },
      });
    } catch {}
  }

  await createAuditLog({
    userId: session.user.id,
    action: "report_user",
    req,
    metadata: { reportedId },
  });

  return NextResponse.json({ success: true }, { status: 201 });
}
