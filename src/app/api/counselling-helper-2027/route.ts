import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const VALID_NRI = ["NRI", "Non-NRI"] as const;
const VALID_GENDER = ["Female", "Male"] as const;

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const rank = Number(body?.rank);
  const nriStatus = String(body?.nriStatus ?? "").trim();
  const genderSplit = String(body?.genderSplit ?? "").trim();
  const allottedBlock = String(body?.allottedBlock ?? "").trim().toUpperCase();
  const roomConfiguration = String(body?.roomConfiguration ?? "").trim();
  const sourceRaw = body?.source;
  const source = sourceRaw == null ? null : String(sourceRaw).trim();

  if (!Number.isInteger(rank) || rank < 1 || rank > 20000) {
    return NextResponse.json({ error: "Rank must be an integer between 1 and 20000." }, { status: 400 });
  }
  if (!VALID_NRI.includes(nriStatus as (typeof VALID_NRI)[number])) {
    return NextResponse.json({ error: "Invalid NRI status." }, { status: 400 });
  }
  if (!VALID_GENDER.includes(genderSplit as (typeof VALID_GENDER)[number])) {
    return NextResponse.json({ error: "Invalid gender split." }, { status: 400 });
  }
  if (!allottedBlock || allottedBlock.length > 8) {
    return NextResponse.json({ error: "Invalid allotted block." }, { status: 400 });
  }
  if (!roomConfiguration || roomConfiguration.length > 80) {
    return NextResponse.json({ error: "Invalid room configuration." }, { status: 400 });
  }
  if (source && source.length > 120) {
    return NextResponse.json({ error: "Invalid source value." }, { status: 400 });
  }

  await prisma.counsellingHelper2027Submission.create({
    data: {
      userId: session.user.id ?? null,
      email: session.user.email ?? null,
      alias: (session.user as any)?.alias ?? null,
      rank,
      nriStatus,
      genderSplit,
      allottedBlock,
      roomConfiguration,
      source,
    },
  });

  return NextResponse.json({ ok: true });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const secret = searchParams.get("secret");
  if (!secret || secret !== process.env.ADMIN_SECRET) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const takeRaw = Number(searchParams.get("take") ?? "200");
  const take = Number.isInteger(takeRaw) ? Math.min(Math.max(takeRaw, 1), 1000) : 200;

  const items = await prisma.counsellingHelper2027Submission.findMany({
    orderBy: { createdAt: "desc" },
    take,
  });

  return NextResponse.json(items, {
    headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" },
  });
}
