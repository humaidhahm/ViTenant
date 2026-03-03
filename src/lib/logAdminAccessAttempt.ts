import { prisma } from "@/lib/prisma";
import { randomUUID } from "crypto";

interface AttemptUser {
  id: string;
  email: string;
  alias: string;
  gender: string | null;
  yearOfStudy: number | null;
  branch: string | null;
  isNri: boolean;
  cgpa: number | null;
  counsellingRank: number | null;
  createdAt: Date;
  verified: boolean;
  isBlocked: boolean;
}

export async function logAdminAccessAttempt({
  attemptedPath,
  ipAddress,
  userAgent,
  user,
}: {
  attemptedPath: string;
  ipAddress?: string;
  userAgent?: string;
  user?: AttemptUser | null;
}) {
  try {
    await (prisma as any).adminAccessAttempt.create({
      data: {
        id: randomUUID(),
        attemptedPath,
        ipAddress: ipAddress ?? null,
        userAgent: userAgent ?? null,
        userId: user?.id ?? null,
        email: user?.email ?? null,
        alias: user?.alias ?? null,
        gender: user?.gender ?? null,
        yearOfStudy: user?.yearOfStudy ?? null,
        branch: user?.branch ?? null,
        isNri: user?.isNri ?? null,
        cgpa: user?.cgpa ?? null,
        counsellingRank: user?.counsellingRank ?? null,
        userCreatedAt: user?.createdAt ?? null,
        isVerified: user?.verified ?? null,
        isBlocked: user?.isBlocked ?? null,
      },
    });
  } catch (err) {
    // Never crash the request due to logging failure
    console.error("[AdminAccessAttempt] Failed to log:", err);
  }
}
