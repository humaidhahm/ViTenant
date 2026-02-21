"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  listingId: string;
  bedsTotal: number;
  bedsFilled: number;
}

type ModalType = "markFilled" | "deactivate" | "delete" | null;

export function ListingActions({ listingId, bedsTotal, bedsFilled }: Props) {
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<ModalType>(null);
  const router = useRouter();
  const alreadyFull = bedsFilled >= bedsTotal;

  async function handleConfirm() {
    setLoading(true);
    if (modal === "markFilled") {
      await fetch(`/api/listings/${listingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bedsFilled: bedsTotal }),
      });
    } else if (modal === "deactivate") {
      await fetch(`/api/listings/${listingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: false }),
      });
    } else if (modal === "delete") {
      await fetch(`/api/listings/${listingId}`, { method: "DELETE" });
    }
    setLoading(false);
    setModal(null);
    router.push("/dashboard");
  }

  const modalConfig = {
    markFilled: {
      icon: "✅",
      title: "Mark room as filled?",
      body: "This will set all beds as occupied. You can still edit the count later.",
      confirmLabel: "Yes, mark filled",
      confirmClass: "bg-green-600 hover:bg-green-500 text-white",
    },
    deactivate: {
      icon: "⏸️",
      title: "Deactivate this room?",
      body: "Your room will be hidden from browse. You can re-activate it later from your dashboard.",
      confirmLabel: "Yes, deactivate",
      confirmClass: "bg-slate-600 hover:bg-slate-500 text-white",
    },
    delete: {
      icon: "🗑️",
      title: "Delete this room?",
      body: "This is permanent and cannot be undone. All join requests will also be removed.",
      confirmLabel: "Yes, delete",
      confirmClass: "bg-red-600 hover:bg-red-500 text-white",
    },
  };

  const cfg = modal ? modalConfig[modal] : null;

  return (
    <>
      <div className="card space-y-3">
        <p className="text-xs text-slate-400 font-medium">Owner Actions</p>
        <button
          onClick={() => setModal("markFilled")}
          disabled={loading || alreadyFull}
          className="btn-primary w-full py-2 text-sm"
          title={alreadyFull ? "Room is already full" : undefined}
        >
          {alreadyFull ? "✓ Room is Full" : "Mark as Filled"}
        </button>
        <button
          onClick={() => setModal("deactivate")}
          disabled={loading}
          className="btn-secondary w-full py-2 text-sm"
        >
          Deactivate Room
        </button>
        <button
          onClick={() => setModal("delete")}
          disabled={loading}
          className="btn-danger w-full py-2 text-sm"
        >
          Delete Room
        </button>
      </div>

      {modal && cfg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => !loading && setModal(null)}
          />
          <div className="relative bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <div className="text-center mb-5">
              <div className="text-4xl mb-3">{cfg.icon}</div>
              <h2 className="text-lg font-bold text-white mb-1">{cfg.title}</h2>
              <p className="text-slate-400 text-sm">{cfg.body}</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setModal(null)}
                disabled={loading}
                className="btn-secondary flex-1 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                disabled={loading}
                className={`flex-1 py-2 text-sm rounded-lg font-semibold transition-colors ${cfg.confirmClass}`}
              >
                {loading ? "Please wait…" : cfg.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
