"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, PauseCircle, Trash2, Check, ChevronUp, ChevronDown, X } from "lucide-react";

const MEN_BLOCKS = [
  { code: "A",  name: "Albert Einstein" },
  { code: "B",  name: "Block B" },
  { code: "BX", name: "BX Block" },
  { code: "C",  name: "Rabindranath Tagore" },
  { code: "D",  name: "Nelson Mandela" },
  { code: "DX", name: "Nelson Mandela (DX)" },
  { code: "E",  name: "Sir CV Raman" },
  { code: "F",  name: "Ramanujam" },
  { code: "G",  name: "Socrates" },
  { code: "H",  name: "John Kennedy" },
  { code: "J",  name: "John Kennedy (J)" },
  { code: "K",  name: "Dr S Radhakrishnan" },
  { code: "L",  name: "Netaji SC Bose" },
  { code: "M",  name: "Quaid-E-Millat" },
  { code: "R",  name: "M Karunanidhi" },
  { code: "T",  name: "Jagdish Chandra Bose" },
];
const LADIES_BLOCKS = [
  { code: "A", name: "Block A" },
  { code: "B", name: "Block B" },
  { code: "C", name: "Block C" },
  { code: "D", name: "Block D" },
  { code: "E", name: "Block E" },
  { code: "F", name: "Block F" },
  { code: "H", name: "Block H" },
  { code: "J", name: "Block J" },
  { code: "S", name: "Block S" },
];

const ALL_CODES = [...MEN_BLOCKS, ...LADIES_BLOCKS].map(b => b.code);

function parseBlockCodes(locationDescription: string | null | undefined): string[] {
  if (!locationDescription) return [];
  // Match both "X Block" (new) and "Block X" (legacy) formats
  const pattern = /\b([A-Z]{1,2})\s+[Bb]lock\b|\b[Bb]lock\s+([A-Z]{1,2})\b/g;
  const results: string[] = [];
  let m;
  while ((m = pattern.exec(locationDescription)) !== null) {
    const code = (m[1] || m[2]).toUpperCase();
    if (ALL_CODES.includes(code) && !results.includes(code)) results.push(code);
  }
  return results;
}

interface Props {
  listingId: string;
  bedsTotal: number;
  bedsFilled: number;
  description?: string | null;
  locationDescription?: string | null;
  hostelType?: "Men's Hostel" | "Ladies Hostel" | null;
  acType?: "AC" | "Non-AC" | null;
}

type ModalType = "markFilled" | "deactivate" | "delete" | null;

export function ListingActions({ listingId, bedsTotal, bedsFilled, description, locationDescription, hostelType, acType }: Props) {
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<ModalType>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editDesc, setEditDesc] = useState(description ?? "");
  const [editBedsTotal, setEditBedsTotal] = useState(bedsTotal);
  const [editBedsFilled, setEditBedsFilled] = useState(bedsFilled);
  const [editBlocks, setEditBlocks] = useState<string[]>(() => parseBlockCodes(locationDescription));
  const router = useRouter();
  const alreadyFull = bedsFilled >= bedsTotal;

  const availableBlocks = hostelType === "Men's Hostel" ? MEN_BLOCKS : hostelType === "Ladies Hostel" ? LADIES_BLOCKS : [];

  function toggleEditBlock(code: string) {
    if (code === "Any") {
      setEditBlocks(["Any"]);
    } else {
      setEditBlocks((prev) => {
        const withoutAny = prev.filter(b => b !== "Any");
        return withoutAny.includes(code) ? withoutAny.filter(b => b !== code) : [...withoutAny, code];
      });
    }
  }
  function moveEditBlock(index: number, dir: -1 | 1) {
    const next = [...editBlocks];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setEditBlocks(next);
  }

  async function handleSaveEdit() {
    setLoading(true);
    const locationDesc = editBlocks.length > 0
      ? (editBlocks[0] === "Any" ? "Any Block" : editBlocks.map(code => `${code} Block`).join(", "))
      : undefined;
    const blockLabel = editBlocks.length > 0 ? (editBlocks[0] === "Any" ? "Any Block" : `${editBlocks[0]} Block`) : null;
    const newTitle = blockLabel && hostelType
      ? `${acType ?? "AC"} Room – ${blockLabel} (${hostelType})`
      : undefined;
    await fetch(`/api/listings/${listingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        description: editDesc,
        bedsTotal: editBedsTotal,
        bedsFilled: Math.min(editBedsFilled, editBedsTotal),
        ...(locationDesc !== undefined && { locationDescription: locationDesc }),
        ...(newTitle !== undefined && { title: newTitle }),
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
          <div className="relative bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-white mb-4">Edit Room</h2>
            <div className="space-y-4">
              {/* Block picker */}
              {availableBlocks.length > 0 && (
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Blocks</label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    <button
                      type="button"
                      onClick={() => toggleEditBlock("Any")}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                        editBlocks[0] === "Any"
                          ? "bg-slate-600 border-slate-500 text-white"
                          : "bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500"
                      }`}
                    >
                      Any
                    </button>
                    <div className="w-px bg-slate-700 mx-0.5" />
                    {availableBlocks.map(({ code, name }) => {
                      const selected = editBlocks.includes(code);
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => toggleEditBlock(code)}
                          title={name}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                            selected
                              ? "bg-blue-600 border-blue-500 text-white"
                              : "bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500"
                          }`}
                        >
                          {code}
                        </button>
                      );
                    })}
                  </div>
                  {editBlocks.length > 0 && (
                    <div className="space-y-1">
                      {editBlocks.map((code, i) => {
                        const info = availableBlocks.find(b => b.code === code);
                        return (
                          <div key={code} className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5">
                            <span className="text-xs text-slate-500 shrink-0">&gt;</span>
                            <span className="text-xs text-white font-semibold shrink-0">{code === "Any" ? "Any Block" : `${code} Block`}</span>
                            <span className="text-xs text-slate-400 flex-1 min-w-0 truncate">{code === "Any" ? "No block preference" : info?.name}</span>
                            <button type="button" onClick={() => moveEditBlock(i, -1)} disabled={i === 0}
                              className="p-0.5 text-slate-400 hover:text-white disabled:opacity-30"><ChevronUp size={12} /></button>
                            <button type="button" onClick={() => moveEditBlock(i, 1)} disabled={i === editBlocks.length - 1}
                              className="p-0.5 text-slate-400 hover:text-white disabled:opacity-30"><ChevronDown size={12} /></button>
                            <button type="button" onClick={() => toggleEditBlock(code)}
                              className="p-0.5 text-slate-400 hover:text-red-400"><X size={12} /></button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {editBlocks.length === 0 && locationDescription && (
                    <p className="text-xs text-slate-500 mt-1">Current: <span className="text-slate-400">{locationDescription?.split(", ").join(" > ")}</span></p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs text-slate-400 mb-1">Description</label>
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  rows={4}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none"
                  placeholder="Describe the room, house rules, what kind of flatmate you're looking forâ€¦"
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
                {loading ? "Savingâ€¦" : "Save Changes"}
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
                {loading ? "Please waitâ€¦" : cfg.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

