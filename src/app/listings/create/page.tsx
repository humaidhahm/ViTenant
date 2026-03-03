"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ChevronUp, ChevronDown, X, Lock, Home, Search } from "lucide-react";

// Block definitions per hostel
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

function genderToHostel(gender?: string | null): "Men's Hostel" | "Ladies Hostel" | null {
  if (gender === "Male") return "Men's Hostel";
  if (gender === "Female") return "Ladies Hostel";
  return null;
}

export default function CreateListingPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const userGender = (session?.user as any)?.gender as string | null | undefined;
  const lockedHostel = genderToHostel(userGender);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [listingType, setListingType] = useState<"looking_for_roommate" | "looking_for_room">("looking_for_roommate");
  const [selectedBlocks, setSelectedBlocks] = useState<string[]>([]);
  const [ac, setAc] = useState<"AC" | "Non-AC" | ("")>("");
  const [hostelType, setHostelType] = useState<"Men's Hostel" | "Ladies Hostel" | "">(lockedHostel ?? "");
  const [bedsTotal, setBedsTotal] = useState("");
  const [bedsFilled, setBedsFilled] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (lockedHostel) setHostelType(lockedHostel);
  }, [lockedHostel]);

  // Reset selected blocks when hostel changes
  useEffect(() => { setSelectedBlocks([]); }, [hostelType]);

  const availableBlocks = hostelType === "Men's Hostel" ? MEN_BLOCKS : hostelType === "Ladies Hostel" ? LADIES_BLOCKS : [];

  function toggleBlock(code: string) {
    if (code === "Any") {
      setSelectedBlocks(["Any"]);
    } else {
      setSelectedBlocks((prev) => {
        const withoutAny = prev.filter(b => b !== "Any");
        return withoutAny.includes(code) ? withoutAny.filter(b => b !== code) : [...withoutAny, code];
      });
    }
  }

  function moveBlock(index: number, dir: -1 | 1) {
    const next = [...selectedBlocks];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setSelectedBlocks(next);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const total = parseInt(bedsTotal);
    const filled = parseInt(bedsFilled);
    if (!hostelType) { setError("Please select Men's Hostel or Ladies Hostel."); return; }
    if (!ac.trim()) { setError("Please choose AC or Non-AC."); return; }
    if (selectedBlocks.length === 0) { setError("Please select at least one block."); return; }
    if (isNaN(total) || total < 1) { setError("Total beds must be at least 1."); return; }
    if (isNaN(filled) || filled < 0) { setError("Beds filled cannot be negative."); return; }
    if (filled > total) { setError("Beds filled cannot exceed total beds."); return; }
    if (!description.trim() || description.trim().length < 20) { setError("Description must be at least 20 characters."); return; }

    const blockName = selectedBlocks[0] === "Any"
      ? "Any Block"
      : selectedBlocks.map((code) => `${code} Block`).join(", ");

    setLoading(true);
    const res = await fetch("/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        blockName,
        hostelType,
        ac,
        bedsTotal: total,
        bedsFilled: filled,
        description: description.trim(),
        listingType,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Something went wrong.");
      return;
    }
    const data = await res.json();
    router.push(`/listings/${data.id}`);
  }

  return (
    <div className="max-w-4xl mx-auto px-4 pt-8 pb-8">
      <div className="mb-5">
        <h1 className="text-3xl font-bold text-white">Post a Room</h1>
        <p className="text-slate-400 mt-1">Your alias will be shown. No personal info is disclosed.</p>
      </div>

      <form onSubmit={handleSubmit} className="card">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-5">
        {/* LEFT COLUMN */}
        <div className="space-y-5">

        {/* Listing Type */}
        <div>
          <label className="label">What are you posting?<span className="text-red-400">*</span></label>
          <div className="grid grid-cols-2 gap-3 mt-1">
            <button
              type="button"
              onClick={() => setListingType("looking_for_roommate")}
              className={`py-3 px-2 rounded-lg font-semibold border transition-all text-sm ${
                listingType === "looking_for_roommate"
                  ? "bg-teal-600 border-teal-500 text-white"
                  : "bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500"
              }`}
            >
              <span className="flex flex-col items-center gap-0.5 leading-tight">
                <span className="flex items-center gap-1.5"><Home className="w-4 h-4" /> Have Room</span>
                <span className="text-[11px] font-normal opacity-80">(Need Roommate)</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setListingType("looking_for_room")}
              className={`py-3 px-2 rounded-lg font-semibold border transition-all text-sm ${
                listingType === "looking_for_room"
                  ? "bg-orange-600 border-orange-500 text-white"
                  : "bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500"
              }`}
            >
              <span className="flex flex-col items-center gap-0.5 leading-tight">
                <span className="flex items-center gap-1.5"><Search className="w-4 h-4" /> Need a Room</span>
                <span className="text-[11px] font-normal opacity-80">(No Room Yet)</span>
              </span>
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-1.5">
            {listingType === "looking_for_roommate"
              ? "You have a room and want someone to join you."
              : "You need a room and want to join someone."}
          </p>
        </div>

        {/* Hostel Type */}
        <div>
          <label className="label">Hostel Type<span className="text-red-400">*</span></label>
          <div className="grid grid-cols-2 gap-3 mt-1">
            {(["Men's Hostel", "Ladies Hostel"] as const).map((opt) => {
              const isSelected = hostelType === opt;
              const isLocked = lockedHostel !== null && lockedHostel !== opt;
              const isMens = opt === "Men's Hostel";
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={isLocked}
                  onClick={() => !isLocked && setHostelType(opt)}
                  className={`relative py-3 rounded-lg font-semibold border transition-all ${
                    isLocked
                      ? isMens
                        ? "bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed"
                        : "bg-pink-950/30 border-pink-900/40 text-pink-700 cursor-not-allowed"
                      : isSelected
                      ? isMens
                        ? "bg-blue-600 border-blue-500 text-white"
                        : "bg-pink-600 border-pink-500 text-white"
                      : "bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500"
                  }`}
                >
                  {isLocked && (
                    <Lock className="w-3 h-3 absolute top-1.5 right-2 opacity-50" />
                  )}
                  {opt}
                </button>
              );
            })}
          </div>
          {lockedHostel && (
            <p className="text-xs text-slate-500 mt-1.5">Locked to your gender profile.</p>
          )}
        </div>

        {/* AC / Non-AC */}
        <div>
          <label className="label">Room Type<span className="text-red-400">*</span></label>
          <div className="grid grid-cols-2 gap-3 mt-1">
            {(["AC", "Non-AC"] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setAc(opt)}
                className={`py-3 rounded-lg font-semibold border transition-all ${
                  ac === opt
                    ? "bg-blue-600 border-blue-500 text-white"
                    : "bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        {/* Beds */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Total Beds<span className="text-red-400">*</span></label>
            <input
              value={bedsTotal}
              onChange={(e) => setBedsTotal(e.target.value.replace(/\D/g, ""))}
              type="number"
              min={1}
              max={20}
              placeholder="4"
              className="input"
              required
            />
          </div>
          <div>
            <label className="label">Beds Already Filled<span className="text-red-400">*</span></label>
            <input
              value={bedsFilled}
              onChange={(e) => setBedsFilled(e.target.value.replace(/\D/g, ""))}
              type="number"
              min={0}
              max={20}
              placeholder="2"
              className="input"
              required
            />
          </div>
        </div>

        </div>{/* end LEFT COLUMN */}

        {/* RIGHT COLUMN */}
        <div className="space-y-5">

        {/* Block Picker — moved to right col */}
        <div>
          <label className="label">Block(s)<span className="text-red-400">*</span></label>
          {!hostelType ? (
            <p className="text-xs text-slate-500 mt-1.5">Select a hostel type first to see blocks.</p>
          ) : (
            <>
              <p className="text-xs text-slate-500 mt-0.5 mb-2">
                Click to add. Drag the order to set priority — first block is shown in the title.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => toggleBlock("Any")}
                  className={`px-3 py-1.5 rounded-lg text-sm font-semibold border transition-all ${
                    selectedBlocks[0] === "Any"
                      ? "bg-slate-600 border-slate-500 text-white"
                      : "bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500"
                  }`}
                >
                  Any
                </button>
                <div className="w-px bg-slate-700 mx-0.5" />
                {availableBlocks.map(({ code, name }) => {
                  const selected = selectedBlocks.includes(code);
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => toggleBlock(code)}
                      title={name}
                      className={`px-3 py-1.5 rounded-lg text-sm font-semibold border transition-all ${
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

              {selectedBlocks.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  <p className="text-xs text-slate-500 font-medium">Priority order (top = most preferred):</p>
                  {selectedBlocks.map((code, i) => {
                    const info = availableBlocks.find((b) => b.code === code);
                    const isAny = code === "Any";
                    return (
                      <div
                        key={code}
                        className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2"
                      >
                        <span className="text-xs text-slate-500 shrink-0">&gt;</span>
                        <span className="text-sm text-white font-semibold shrink-0">{isAny ? "Any Block" : `${code} Block`}</span>
                        <span className="text-xs text-slate-400 flex-1 min-w-0 truncate">{isAny ? "No block preference" : info?.name}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button type="button" onClick={() => moveBlock(i, -1)} disabled={i === 0}
                            className="p-0.5 rounded text-slate-400 hover:text-white disabled:opacity-30 transition-colors">
                            <ChevronUp size={14} />
                          </button>
                          <button type="button" onClick={() => moveBlock(i, 1)} disabled={i === selectedBlocks.length - 1}
                            className="p-0.5 rounded text-slate-400 hover:text-white disabled:opacity-30 transition-colors">
                            <ChevronDown size={14} />
                          </button>
                          <button type="button" onClick={() => toggleBlock(code)}
                            className="p-0.5 rounded text-slate-400 hover:text-red-400 transition-colors ml-0.5">
                            <X size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* Description */}
        <div>
          <label className="label">Description<span className="text-red-400">*</span></label>
          <div className="relative">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value.slice(0, 1000))}
              placeholder="Any extra details – rules, amenities, preferences, sleep schedule…"
              className="input min-h-[110px] resize-none pb-6"
              required
              minLength={20}
              maxLength={1000}
            />
            <span className={`absolute bottom-2 right-3 text-[11px] pointer-events-none ${
              description.length < 20 ? "text-red-400" : description.length >= 950 ? "text-yellow-400" : "text-slate-500"
            }`}>
              {description.length}/1000{description.length < 20 && ` (${20 - description.length} more)`}
            </span>
          </div>
        </div>

        {error && (
          <div className="bg-red-950 border border-red-800 text-red-300 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        <div className="flex gap-3 pt-1">
          <button type="submit" disabled={loading} className="btn-primary flex-1 py-3">
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Posting your room…
              </span>
            ) : "Post Room"}
          </button>
          <button type="button" onClick={() => router.back()} className="btn-secondary px-6">
            Cancel
          </button>
        </div>

        </div>{/* end RIGHT COLUMN */}

        </div>{/* end grid */}
      </form>
    </div>
  );
}
