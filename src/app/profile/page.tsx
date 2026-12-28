import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ProfileClient } from "@/components/ProfileClient";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Profile - ViTenant 2.0",
  description: "Manage your anonymous profile and account settings.",
};

export default async function ProfilePage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const profile = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      alias: true,
      gender: true,
      yearOfStudy: true,
      branch: true,
      isNri: true,
      bio: true,
      cgpa: true,
      counsellingRank: true,
      aliasRegenCount: true,
    },
  });

  if (!profile) redirect("/login");

  return (
    <ProfileClient
      initialProfile={profile}
      userEmail={session.user.email ?? ""}
    />
  );
}