"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

interface Props {
  requestId: string;
}

export function WithdrawRequestButton({ requestId }: Props) {
  const [loading, setLoading] = useState(false);
  const [withdrawn, setWithdrawn] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const router = useRouter();

  async function handleWithdraw() {
    if (!confirm) {
      setConfirm(true);
      return;
    }
    setLoading(true);
    const res = await fetch(`/api/requests/${requestId}`, { method: "DELETE" });
    setLoading(false);
    if (res.ok) {
      setWithdrawn(true);
      router.refresh();
    }
  }

  if (withdrawn) {
    return <span className="text-xs text-slate-500 shrink-0">Withdrawn</span>;
  }

  return (
    <button
      onClick={handleWithdraw}
      disabled={loading}
      className={`shrink-0 flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg font-medium transition-colors border ${
        confirm
          ? "bg-red-900/60 border-red-700 text-red-300 hover:bg-red-800/60"
          : "bg-slate-800 border-slate-700 text-slate-400 hover:text-white hover:border-slate-500"
      }`}
    >
      {loading ? (
        <span className="inline-block w-3 h-3 border border-slate-400 border-t-transparent rounded-full animate-spin" />
      ) : (
        <>
          <X className="w-3 h-3" />
          {confirm ? "Confirm Withdraw" : "Withdraw"}
        </>
      )}
    </button>
  );
}
