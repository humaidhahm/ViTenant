"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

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
  const [blockName, setBlockName] = useState("");
  const [ac, setAc] = useState<"AC" | "Non-AC" | ("")>("");
  const [hostelType, setHostelType] = useState<"Men's Hostel" | "Ladies Hostel" | "">(lockedHostel ?? "");

  // Auto-select hostel type once session loads
  useEffect(() => {
    if (lockedHostel) setHostelType(lockedHostel);
  }, [lockedHostel]);
  const [bedsTotal, setBedsTotal] = useState("");
  const [bedsFilled, setBedsFilled] = useState("");
  const [description, setDescription] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const total = parseInt(bedsTotal);
    const filled = parseInt(bedsFilled);
    if (!hostelType) { setError("Please select Men's Hostel or Ladies Hostel."); return; }
    if (!ac.trim()) { setError("Please choose AC or Non-AC."); return; }
    if (isNaN(total) || total < 1) { setError("Total beds must be at least 1."); return; }
    if (isNaN(filled) || filled < 0) { setError("Beds filled cannot be negative."); return; }
    if (filled > total) { setError("Beds filled cannot exceed total beds."); return; }
    if (!description.trim() || description.trim().length < 20) { setError("Description must be at least 20 characters."); return; }
    setLoading(true);
    const res = await fetch("/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        blockName: blockName.trim(),
        hostelType,
        ac,
        bedsTotal: total,
        bedsFilled: filled,
        description: description.trim(),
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
    <div className="max-w-lg mx-auto px-4 pt-14 pb-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Post a Room</h1>
        <p className="text-slate-400 mt-1">Your alias will be shown. No personal info is disclosed.</p>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-6">
        {/* Hostel Type */}
        <div>
          <label className="label">Hostel Type *</label>
          <div className="grid grid-cols-2 gap-3 mt-1">
            {(["Men's Hostel", "Ladies Hostel"] as const).map((opt) => {
              const isSelected = hostelType === opt;
              const isLocked = lockedHostel !== null && lockedHostel !== opt;
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={isLocked}
                  onClick={() => !isLocked && setHostelType(opt)}
                  className={`py-3 rounded-lg font-semibold border transition-all ${
                    isSelected
                      ? opt === "Men's Hostel"
                        ? "bg-blue-600 border-blue-500 text-white"
                        : "bg-pink-600 border-pink-500 text-white"
                      : isLocked
                      ? "bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed"
                      : "bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500"
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {lockedHostel && (
            <p className="text-xs text-slate-500 mt-1.5">Locked based on your gender profile.</p>
          )}
        </div>

        {/* Block Name */}
        <div>
          <label className="label">Block Name *</label>
          <input
            value={blockName}
            onChange={(e) => setBlockName(e.target.value)}
            placeholder="e.g. S Block, Jhansi Rani Block, Albert Einstein Block, F Block"
            className="input"
            required
            maxLength={120}
          />
        </div>

        {/* AC / Non-AC */}
        <div>
          <label className="label">Room Type *</label>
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
            <label className="label">Total Beds *</label>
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
            <label className="label">Beds Already Filled *</label>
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

        {/* Description */}
        <div>
          <label className="label">Description <span className="text-red-400">*</span></label>
          <div className="relative">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value.slice(0, 1000))}
              placeholder="Any extra details – rules, amenities, preferences, sleep schedule…"
              className="input min-h-[90px] resize-none pb-6"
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
      </form>
    </div>
  );
}
