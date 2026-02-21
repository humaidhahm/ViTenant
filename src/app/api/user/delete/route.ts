import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // All related data (listings, requests, conversations, messages, blocks,
  // reports, sessions, accounts, tokens) has onDelete: Cascade in the schema —
  // a single user delete triggers Postgres to clean everything up automatically.
  await prisma.user.delete({ where: { id: session.user.id } });

  return NextResponse.json({ success: true });
}
