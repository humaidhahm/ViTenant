"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  listingId: string;
}

export function ListingActions({ listingId }: Props) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function deactivate() {
    if (!confirm("Mark this room as inactive?")) return;
    setLoading(true);
    await fetch(`/api/listings/${listingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: false }),
    });
    setLoading(false);
    router.push("/dashboard");
  }

  async function deleteListing() {
    if (!confirm("Delete this room permanently?")) return;
    setLoading(true);
    await fetch(`/api/listings/${listingId}`, { method: "DELETE" });
    setLoading(false);
    router.push("/dashboard");
  }

  return (
    <div className="card space-y-3">
      <p className="text-xs text-slate-400 font-medium">Owner Actions</p>
      <button
        onClick={deactivate}
        disabled={loading}
        className="btn-secondary w-full py-2 text-sm"
      >
        Deactivate Room
      </button>
      <button
        onClick={deleteListing}
        disabled={loading}
        className="btn-danger w-full py-2 text-sm"
      >
        Delete Room
      </button>
    </div>
  );
}
