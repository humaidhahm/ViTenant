import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const { email } = await req.json();
  if (!email || !email.endsWith("@vitstudent.ac.in")) {
    return NextResponse.json({ exists: false });
  }
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  return NextResponse.json({ exists: !!user });
}
