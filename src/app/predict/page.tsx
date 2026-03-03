import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import RoomPredictor from "@/components/RoomPredictor";

export const metadata: Metadata = {
  title: "Room Predictor — ViTenant",
  description: "Predict which VIT Vellore hostel rooms and blocks you can get based on your NCGPA rank, group, and preferences.",
};

export default async function PredictPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { counsellingRank: true, isNri: true },
  });

  return (
    <div className="min-h-screen">
      <div className="max-w-4xl mx-auto px-4 pt-6 pb-12 sm:pt-10">
        <div className="mb-8 pt-2">
          <h1 className="text-3xl font-bold text-white">Hostel Room Predictor</h1>
          <p className="text-slate-400 mt-1">
            Enter your NCGPA rank to see which blocks and room types you&apos;re likely to get during 2026 hostel counselling.
          </p>
        </div>
        <RoomPredictor initialRank={user?.counsellingRank ?? null} isNri={user?.isNri ?? false} />
      </div>
    </div>
  );
}
