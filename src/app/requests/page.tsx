
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { RequestActions } from "@/components/RequestActions";
import { WithdrawRequestButton } from "@/components/WithdrawRequestButton";
import Link from "next/link";
import { CheckCircle2, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Join Requests — ViTenant 2.0",
  description: "Review incoming and sent roommate join requests.",
};


export default async function RequestsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const userId = session.user.id;

  const [received, sent] = await Promise.all([
    prisma.joinRequest.findMany({
      where: { receiverId: userId },
      select: {
        id: true,
        message: true,
        status: true,
        createdAt: true,
        listing: { select: { id: true, title: true } },
        sender: { select: { alias: true, gender: true, yearOfStudy: true, isNri: true, branch: true, bio: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.joinRequest.findMany({
      where: { senderId: userId },
      select: {
        id: true,
        message: true,
        status: true,
        createdAt: true,
        listing: { select: { id: true, title: true } },
        receiver: { select: { alias: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="max-w-4xl mx-auto px-4 pt-14 pb-10">
      <h1 className="text-3xl font-bold text-white mb-8">Join Requests</h1>

      <div className="space-y-10">
        {/* Received requests */}
        <section>
          <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
            <ArrowDownLeft className="w-6 h-6 text-green-400" />
            Received Requests
            {received.filter((r) => r.status === "pending").length > 0 && (
              <span className="badge bg-yellow-900 text-yellow-300 border border-transparent ml-2">
                {received.filter((r) => r.status === "pending").length} pending
              </span>
            )}
          </h2>
          {received.length === 0 ? (
            <p className="text-slate-500">No requests received yet.</p>
          ) : (
            <div className="space-y-3">
              {received.map((r) => (
                <div key={r.id} className="card">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-blue-400 font-mono text-sm">{r.sender.alias}</span>
                        <StatusBadge status={r.status} />
                      </div>
                      {/* Sender profile details */}
                      <div className="flex flex-wrap gap-2 my-2">
                        {r.sender.gender && (
                          <span className="text-xs bg-slate-800 border border-transparent text-slate-300 px-2 py-0.5 rounded-full">
                            {r.sender.gender}
                          </span>
                        )}
                        {r.sender.yearOfStudy && (
                          <span className="text-xs bg-slate-800 border border-transparent text-slate-300 px-2 py-0.5 rounded-full">
                            {[,"1st","2nd","3rd","4th","5th"][r.sender.yearOfStudy] ?? `${r.sender.yearOfStudy}th`} Year
                          </span>
                        )}
                        {r.sender.branch && (
                          <span className="text-xs bg-slate-800 border border-transparent text-slate-300 px-2 py-0.5 rounded-full">
                            {r.sender.branch}
                          </span>
                        )}
                        {r.sender.isNri && (
                          <span className="text-xs bg-amber-950 border border-transparent text-amber-300 px-2 py-0.5 rounded-full">
                            NRI
                          </span>
                        )}
                      </div>
                      {r.sender.bio && (
                        <p className="text-slate-500 text-xs italic mb-2">&ldquo;{r.sender.bio}&rdquo;</p>
                      )}
                      <Link
                        href={`/listings/${r.listing.id}`}
                        className="text-slate-300 text-sm hover:text-white"
                      >
                        {r.listing.title}
                      </Link>
                      <p className="text-slate-400 text-sm mt-2 italic">&ldquo;{r.message}&rdquo;</p>
                      <p className="text-xs text-slate-600 mt-1">
                        {new Date(r.createdAt).toLocaleDateString("en-IN")}
                      </p>
                    </div>
                    {r.status === "pending" && (
                      <RequestActions requestId={r.id} />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Sent requests */}
        <section>
          <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
            <ArrowUpRight className="w-6 h-6 text-blue-400" />
            Sent Requests
          </h2>
          {sent.length === 0 ? (
            <p className="text-slate-500">No requests sent yet.</p>
          ) : (
            <div className="space-y-3">
              {sent.map((r) => (
                <div key={r.id} className={`card ${
                  r.status === "accepted" ? "border-transparent bg-green-950/20" : ""
                }`}>
                  {r.status === "accepted" && (
                    <div className="flex items-center justify-between mb-3 pb-3 border-b border-transparent">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-green-400" />
                        <span className="text-green-400 font-semibold text-sm">Your request was accepted!</span>
                      </div>
                      <Link href="/chat" className="text-xs bg-green-700 hover:bg-green-600 text-white px-3 py-1.5 rounded-lg font-medium transition-colors">
                        Chat now →
                      </Link>
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-slate-300 text-sm">To: </span>
                        <span className="text-blue-400 font-mono text-sm">{r.receiver.alias}</span>
                        <StatusBadge status={r.status} />
                      </div>
                      <Link
                        href={`/listings/${r.listing.id}`}
                        className="text-slate-300 text-sm hover:text-white"
                      >
                        {r.listing.title}
                      </Link>
                      <p className="text-slate-400 text-sm mt-2 italic">"{r.message}"</p>
                      <p className="text-xs text-slate-600 mt-1">
                        {new Date(r.createdAt).toLocaleDateString("en-IN")}
                      </p>
                    </div>
                    {r.status === "pending" && (
                      <WithdrawRequestButton requestId={r.id} />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending: "bg-yellow-950 text-yellow-300 border-transparent",
    accepted: "bg-green-950 text-green-300 border-transparent",
    rejected: "bg-red-950 text-red-300 border-transparent",
  };
  return (
    <span className={`badge border text-xs ${map[status] ?? ""}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}
