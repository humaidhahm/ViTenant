import { NextRequest, NextResponse } from "next/server";
// NOTE: GET uses no request param but PATCH does
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateAlias } from "@/lib/alias";

// Locked until 2027 hostel counselling ranks come out — flip to false to unlock.
const RANK_LOCKED: boolean = true;

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      alias: true,
      gender: true,
      yearOfStudy: true,
      branch: true,
      isNri: true,
      bio: true,
      cgpa: true,
      counsellingRank: true,
      createdAt: true,
      aliasRegenCount: true,
    },
  });
  return NextResponse.json(user, {
    headers: { "Cache-Control": "private, max-age=60, stale-while-revalidate=120" },
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const { gender, yearOfStudy, branch, isNri, bio, cgpa, counsellingRank, regenAlias, customAlias } = body;

  if (regenAlias) {
    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });
    if (user.aliasRegenCount >= 1) {
      return NextResponse.json({ error: "You can only regenerate your alias once." }, { status: 400 });
    }
    // Generate candidates in bulk and pick the first unused one
    const candidates = Array.from({ length: 20 }, () => generateAlias());
    const taken = await prisma.user.findMany({
      where: { alias: { in: candidates } },
      select: { alias: true },
    });
    const takenSet = new Set(taken.map((u) => u.alias));
    const alias = candidates.find((c) => !takenSet.has(c)) ?? candidates[0];
    const updated = await prisma.user.update({
      where: { id: session.user.id },
      data: { alias, aliasRegenCount: { increment: 1 } },
    });
    return NextResponse.json({ alias: updated.alias });
  }

  if (customAlias !== undefined) {
    const trimmed = String(customAlias).trim();
    if (!/^[a-zA-Z0-9_]{3,25}$/.test(trimmed)) {
      return NextResponse.json(
        { error: "Username must be 3–25 characters and contain only letters, numbers, or underscores." },
        { status: 400 }
      );
    }
    const conflict = await prisma.user.findFirst({
      where: { alias: trimmed, NOT: { id: session.user.id } },
    });
    if (conflict) {
      return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
    }
    const updated = await prisma.user.update({
      where: { id: session.user.id },
      data: { alias: trimmed },
    });
    return NextResponse.json({ alias: updated.alias });
  }

  if (bio !== undefined && String(bio).length > 300)
    return NextResponse.json({ error: "Bio must be 300 characters or fewer." }, { status: 400 });

  if (cgpa !== undefined && cgpa !== null && cgpa !== "") {
    const v = Number(cgpa);
    if (isNaN(v) || v < 0 || v > 10)
      return NextResponse.json({ error: "CGPA must be between 0 and 10." }, { status: 400 });
  }

  const hasOtherProfileFields =
    gender !== undefined ||
    yearOfStudy !== undefined ||
    branch !== undefined ||
    isNri !== undefined ||
    bio !== undefined ||
    cgpa !== undefined;

  if (RANK_LOCKED && counsellingRank !== undefined && !hasOtherProfileFields) {
    return NextResponse.json(
      { error: "Counselling rank updates are temporarily locked until 2027 ranks are released." },
      { status: 403 }
    );
  }

  if (!RANK_LOCKED && counsellingRank !== undefined && counsellingRank !== null && counsellingRank !== "") {
    const v = Number(counsellingRank);
    if (!Number.isInteger(v) || v < 1)
      return NextResponse.json({ error: "Counselling rank must be a positive integer." }, { status: 400 });
    if (v > 7500)
      return NextResponse.json({ error: "Counselling rank must be 7500 or below." }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: session.user.id },
    data: {
      ...(gender !== undefined && { gender }),
      ...(yearOfStudy !== undefined && { yearOfStudy: Number(yearOfStudy) }),
      ...(branch !== undefined && { branch }),
      ...(isNri !== undefined && { isNri }),
      ...(bio !== undefined && { bio: String(bio) }),
      ...(!RANK_LOCKED &&
        counsellingRank !== undefined && {
          counsellingRank: counsellingRank === null || counsellingRank === "" ? null : Number(counsellingRank),
        }),
      ...(cgpa !== undefined && { cgpa: cgpa === "" || cgpa === null ? null : Number(cgpa) }),
    },
    select: {
      id: true,
      alias: true,
      gender: true,
      yearOfStudy: true,
      branch: true,
      isNri: true,
      bio: true,
      cgpa: true,
      counsellingRank: true,
      aliasRegenCount: true,
    },
  });

  return NextResponse.json(updated);
}
