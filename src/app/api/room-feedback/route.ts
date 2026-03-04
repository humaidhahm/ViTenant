import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const VALID_SIGNALS = ["too_high", "too_low", "correct"];
const VALID_GENDERS = ["M", "F"];
const VALID_GROUPS  = ["G1", "G2", "G3", "G4"];

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { rank, gender, group, block, beds, ac, signal } = await req.json();

    if (!rank || !gender || !group || !block || beds == null || ac == null || !signal)
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    if (!VALID_SIGNALS.includes(signal) || !VALID_GENDERS.includes(gender) || !VALID_GROUPS.includes(group))
      return NextResponse.json({ error: "Invalid value" }, { status: 400 });
    if (typeof rank !== "number" || rank < 1 || rank > 20000)
      return NextResponse.json({ error: "Invalid rank" }, { status: 400 });

    await prisma.roomDataSubmission.create({
      data: { rank, gender, group, block, beds: Number(beds), ac: Boolean(ac), signal },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[room-feedback]", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
