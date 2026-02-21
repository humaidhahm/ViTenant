"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, PauseCircle, Trash2, Check } from "lucide-react";

interface Props {
  listingId: string;
  bedsTotal: number;
  bedsFilled: number;
  description?: string | null;
}

type ModalType = "markFilled" | "deactivate" | "delete" | null;

export function ListingActions({ listingId, bedsTotal, bedsFilled, description }: Props) {
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<ModalType>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editDesc, setEditDesc] = useState(description ?? "");
  const [editBedsTotal, setEditBedsTotal] = useState(bedsTotal);
  const [editBedsFilled, setEditBedsFilled] = useState(bedsFilled);
  const router = useRouter();
  const alreadyFull = bedsFilled >= bedsTotal;

  async function handleSaveEdit() {
    setLoading(true);
    await fetch(`/api/listings/${listingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        description: editDesc,
        bedsTotal: editBedsTotal,
        bedsFilled: Math.min(editBedsFilled, editBedsTotal),
      }),
    });
    setLoading(false);
    setShowEdit(false);
    router.refresh();
  }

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
      icon: <CheckCircle2 className="w-10 h-10 text-green-400 mx-auto mb-3" />,
      title: "Mark room as filled?",
      body: "This will set all beds as occupied. You can still edit the count later.",
      confirmLabel: "Yes, mark filled",
      confirmClass: "bg-green-600 hover:bg-green-500 text-white",
    },
    deactivate: {
      icon: <PauseCircle className="w-10 h-10 text-slate-400 mx-auto mb-3" />,
      title: "Deactivate this room?",
      body: "Your room will be hidden from browse. You can re-activate it later from your dashboard.",
      confirmLabel: "Yes, deactivate",
      confirmClass: "bg-slate-600 hover:bg-slate-500 text-white",
    },
    delete: {
      icon: <Trash2 className="w-10 h-10 text-red-400 mx-auto mb-3" />,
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
          {alreadyFull ? (
            <span className="flex items-center justify-center gap-1.5">
              <Check className="w-4 h-4" /> Room is Full
            </span>
          ) : "Mark as Filled"}
        </button>
        <button
          onClick={() => setShowEdit(true)}
          disabled={loading}
          className="btn-secondary w-full py-2 text-sm"
        >
          Edit Room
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

      {/* Edit form overlay */}
      {showEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => !loading && setShowEdit(false)}
          />
          <div className="relative bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h2 className="text-lg font-bold text-white mb-4">Edit Room</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Description</label>
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  rows={4}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none"
                  placeholder="Describe the room, house rules, what kind of flatmate you're looking for…"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Total Beds</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={editBedsTotal}
                    onChange={(e) => setEditBedsTotal(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Beds Filled</label>
                  <input
                    type="number"
                    min={0}
                    max={editBedsTotal}
                    value={editBedsFilled}
                    onChange={(e) => setEditBedsFilled(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setShowEdit(false)}
                disabled={loading}
                className="btn-secondary flex-1 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={loading}
                className="flex-1 py-2 text-sm rounded-lg font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors"
              >
                {loading ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {modal && cfg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => !loading && setModal(null)}
          />
          <div className="relative bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <div className="text-center mb-5">
              {cfg.icon}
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
