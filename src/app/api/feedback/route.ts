import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);

  let type: string, title: string, description: string;
  try {
    const body = await req.json();
    type = body.type;
    title = body.title;
    description = body.description;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!type || !title?.trim() || !description?.trim()) {
    return NextResponse.json({ error: "All fields are required." }, { status: 400 });
  }
  if (title.length > 100 || description.length > 2000) {
    return NextResponse.json({ error: "Input too long." }, { status: 400 });
  }

  const email = session?.user?.email ?? null;
  const alias = (session?.user as any)?.alias ?? null;

  try {
    await prisma.feedback.create({
      data: {
        type,
        title: title.trim(),
        description: description.trim(),
        email,
        alias,
      },
    });
  } catch (e: any) {
    console.error("[feedback] DB error:", e?.message);
    return NextResponse.json({ error: "Failed to save feedback. Please try again." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

export async function GET(req: NextRequest) {
  const start = Date.now();
  // Simple secret-key guard — pass ?secret=YOUR_ADMIN_SECRET in the URL
  const { searchParams } = new URL(req.url);
  const secret = searchParams.get("secret");
  if (!secret || secret !== process.env.ADMIN_SECRET) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const items = await prisma.feedback.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  const elapsed = Date.now() - start;
  if (elapsed > 500) {
    console.warn(`[SLOW API] /feedback took ${elapsed}ms`);
  }
  return NextResponse.json(items, {
    headers: {
      "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
    },
  });
}
