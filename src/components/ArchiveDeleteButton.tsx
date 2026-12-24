"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

interface Props {
  listingId: string;
}

export function ArchiveDeleteButton({ listingId }: Props) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleDelete() {
    if (!confirm("Delete this listing permanently? This cannot be undone.")) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/listings/${listingId}`, { method: "DELETE" });
      if (res.ok) {
        router.refresh();
      } else {
        alert("Could not delete this listing. Please try again.");
      }
    } catch {
      alert("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      title="Delete listing"
      className={`shrink-0 flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg border border-transparent font-medium transition-colors bg-red-950 text-red-300 hover:bg-red-900 disabled:opacity-50`}
    >
      {loading ? (
        <span className="inline-block w-3 h-3 border border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        <Trash2 className="w-3 h-3" />
      )}
      Delete
    </button>
  );
}
