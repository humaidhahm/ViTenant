"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { EyeOff, Eye } from "lucide-react";

interface Props {
  listingId: string;
  isActive: boolean;
}

export function CloseListing({ listingId, isActive }: Props) {
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(isActive);
  const router = useRouter();

  async function toggle() {
    const next = !active;
    if (!confirm(next ? "Reopen this listing?" : "Close this listing? It will be hidden from Browse Rooms.")) return;
    setLoading(true);
    const res = await fetch(`/api/listings/${listingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: next }),
    });
    setLoading(false);
    if (res.ok) {
      setActive(next);
      router.refresh();
    }
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      title={active ? "Close listing" : "Reopen listing"}
      className={`shrink-0 flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors ${
        active
          ? "bg-slate-700 border-slate-600 text-slate-300 hover:bg-red-950 hover:border-red-800 hover:text-red-300"
          : "bg-green-950 border-green-800 text-green-300 hover:bg-green-900"
      }`}
    >
      {loading ? (
        <span className="inline-block w-3 h-3 border border-current border-t-transparent rounded-full animate-spin" />
      ) : active ? (
        <><EyeOff className="w-3 h-3" /> Close</>
      ) : (
        <><Eye className="w-3 h-3" /> Reopen</>
      )}
    </button>
  );
}
