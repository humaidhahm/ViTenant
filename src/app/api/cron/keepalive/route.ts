import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Lightweight DB ping to prevent Supabase free-tier auto-pause.
// Called by Vercel cron every 5 minutes.
export async function GET() {
  await prisma.$queryRaw`SELECT 1`;
  return NextResponse.json({ ok: true, ts: new Date().toISOString() });
}
