import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let blockedId: string;
  try {
    const body = await req.json();
    blockedId = body.blockedId;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (!blockedId || blockedId === session.user.id) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  await prisma.block.upsert({
    where: { blockerId_blockedId: { blockerId: session.user.id, blockedId } },
    update: {},
    create: { blockerId: session.user.id, blockedId },
  });

  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let blockedId: string;
  try {
    const body = await req.json();
    blockedId = body.blockedId;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  await prisma.block.deleteMany({
    where: { blockerId: session.user.id, blockedId },
  });

  return NextResponse.json({ success: true });
}
