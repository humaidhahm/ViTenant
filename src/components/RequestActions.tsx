"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  requestId: string;
}

export function RequestActions({ requestId }: Props) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleAction(status: "accepted" | "rejected") {
    setLoading(true);
    await fetch(`/api/requests/${requestId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="flex gap-2 shrink-0">
      <button
        onClick={() => handleAction("accepted")}
        disabled={loading}
        className="btn-primary text-xs px-3 py-1.5"
      >
        Accept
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
