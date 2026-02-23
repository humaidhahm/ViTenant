import { prisma } from "@/lib/prisma";
import { FeedbackList } from "@/components/FeedbackList";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Feedback — Admin" };

export default async function AdminFeedbackPage() {
  const items = await prisma.feedback.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return <FeedbackList initial={items.map((i) => ({ ...i, createdAt: i.createdAt.toISOString() }))} />;
}
