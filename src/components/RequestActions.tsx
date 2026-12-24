"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check } from "lucide-react";

interface Props {
  requestId: string;
}

export function RequestActions({ requestId }: Props) {
  const [loading, setLoading] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [rejected, setRejected] = useState(false);
  const router = useRouter();

  async function handleAction(status: "accepted" | "rejected") {
    setLoading(true);
    await fetch(`/api/requests/${requestId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setLoading(false);
    if (status === "accepted") {
      setAccepted(true);
    } else {
      setRejected(true);
      router.refresh();
    }
  }

  if (accepted) {
    return (
      <div className="shrink-0 flex flex-col items-end gap-2">
        <div className="bg-green-950/60 border border-transparent rounded-lg px-3 py-2 text-right">
          <p className="text-green-400 text-xs font-semibold flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> Accepted!
            </p>
          <p className="text-green-500/80 text-xs mt-0.5">A chat has been opened</p>
        </div>
        <Link
          href="/chat"
          className="text-xs bg-green-700 hover:bg-green-600 text-white px-3 py-1.5 rounded-lg font-medium transition-colors"
        >
          Open Chat →
        </Link>
      </div>
    );
  }

  if (rejected) {
    return (
      <span className="text-xs text-slate-500 shrink-0">Rejected</span>
    );
  }

  return (
    <div className="flex gap-2 shrink-0">
      <button
        onClick={() => handleAction("accepted")}
        disabled={loading}
        className="btn-primary text-xs px-3 py-1.5"
      >
        {loading ? <span className="inline-block w-3 h-3 border border-white border-t-transparent rounded-full animate-spin" /> : "Accept"}
      </button>
      <button
        onClick={() => handleAction("rejected")}
        disabled={loading}
        className="btn-secondary text-xs px-3 py-1.5"
      >
        Reject
      </button>
    </div>
  );
}
