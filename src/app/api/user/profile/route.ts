import { NextRequest, NextResponse } from "next/server";
// NOTE: GET uses no request param but PATCH does
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateAlias } from "@/lib/alias";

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
      createdAt: true,
      aliasRegenCount: true,
    },
  });
  return NextResponse.json(user);
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { gender, yearOfStudy, branch, isNri, bio, regenAlias } = body;

  if (regenAlias) {
    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });
    if (user.aliasRegenCount >= 1) {
      return NextResponse.json({ error: "You can only regenerate your alias once." }, { status: 400 });
    }
    let alias = "";
    let attempts = 0;
    while (attempts < 20) {
      alias = generateAlias();
      const conflict = await prisma.user.findUnique({ where: { alias } });
      if (!conflict) break;
      attempts++;
    }
    const updated = await prisma.user.update({
      where: { id: session.user.id },
      data: { alias, aliasRegenCount: { increment: 1 } },
    });
    return NextResponse.json({ alias: updated.alias });
  }

  const updated = await prisma.user.update({
    where: { id: session.user.id },
    data: {
      ...(gender !== undefined && { gender }),
      ...(yearOfStudy !== undefined && { yearOfStudy: Number(yearOfStudy) }),
      ...(branch !== undefined && { branch }),
      ...(isNri !== undefined && { isNri }),
      ...(bio !== undefined && { bio }),
    },
    select: {
      id: true,
      alias: true,
      gender: true,
      yearOfStudy: true,
      branch: true,
      isNri: true,
      bio: true,
      aliasRegenCount: true,
    },
  });

  return NextResponse.json(updated);
}
