import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { randomUUID } from "crypto";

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

  await prisma.feedback.create({
    data: {
      id: randomUUID(),
      type,
      title: title.trim(),
      description: description.trim(),
      email,
      alias,
    },
  });

  return NextResponse.json({ ok: true });
}

export async function GET(req: NextRequest) {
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
  return NextResponse.json(items);
}
