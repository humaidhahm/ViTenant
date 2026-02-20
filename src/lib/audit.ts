import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";

interface AuditLogInput {
  userId?: string;
  action: string;
  req?: NextRequest;
  metadata?: Record<string, unknown>;
}

export async function createAuditLog({ userId, action, req, metadata }: AuditLogInput) {
  try {
    const ip =
      req?.headers.get("x-forwarded-for")?.split(",")[0] ||
      req?.headers.get("x-real-ip") ||
      undefined;
    const ua = req?.headers.get("user-agent") || undefined;

    await prisma.auditLog.create({
      data: {
        userId,
        action,
        ipAddress: ip,
        deviceFingerprint: ua,
        metadata: metadata ? JSON.stringify(metadata) : undefined,
      },
    });
  } catch (e) {
    console.error("Audit log error:", e);
  }
}
