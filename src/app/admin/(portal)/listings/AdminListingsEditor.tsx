"use client";
import { useState } from "react";
import { ChevronUp, ChevronDown, X, Pencil, Check } from "lucide-react";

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

const ALL_BLOCKS = [...MEN_BLOCKS, ...LADIES_BLOCKS];
const ALL_CODES = ALL_BLOCKS.map(b => b.code);

function parseBlockCodes(loc: string | null | undefined): string[] {
  if (!loc) return [];
  // Match both "X Block" (new) and "Block X" (legacy) formats
  const pattern = /\b([A-Z]{1,2})\s+[Bb]lock\b|\b[Bb]lock\s+([A-Z]{1,2})\b/g;
  const results: string[] = [];
  let m;
  while ((m = pattern.exec(loc)) !== null) {
    const code = (m[1] || m[2]).toUpperCase();
    if (ALL_CODES.includes(code) && !results.includes(code)) results.push(code);
  }
  return results;
}

interface Listing {
  id: string;
  title: string;
  description: string | null;
  locationDescription: string | null;
  roomConfiguration: string;
  bedsTotal: number;
  bedsFilled: number;
  isActive: boolean;
  ownerAlias: string;
  ownerCgpa: number | null;
  ownerCounsellingRank: number | null;
  createdAt: string;
  listingType: string;
}

function BlockPicker({
  hostelType,
  blocks,
  onChange,
}: {
  hostelType: "Men's Hostel" | "Ladies Hostel" | null;
  blocks: string[];
  onChange: (b: string[]) => void;
}) {
  const available = hostelType === "Men's Hostel" ? MEN_BLOCKS : hostelType === "Ladies Hostel" ? LADIES_BLOCKS : ALL_BLOCKS;

  function toggle(code: string) {
    if (code === "Any") {
      onChange(["Any"]);
    } else {
      const withoutAny = blocks.filter(b => b !== "Any");
      onChange(withoutAny.includes(code) ? withoutAny.filter(b => b !== code) : [...withoutAny, code]);
    }
  }
  function move(i: number, dir: -1 | 1) {
    const next = [...blocks];
    const t = i + dir;
    if (t < 0 || t >= next.length) return;
    [next[i], next[t]] = [next[t], next[i]];
    onChange(next);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => toggle("Any")}
          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
            blocks[0] === "Any"
              ? "bg-slate-600 border-slate-500 text-white"
              : "bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500"
          }`}
        >
          Any
        </button>
        <div className="w-px bg-slate-700 mx-0.5" />
        {available.map(({ code, name }) => (
          <button
            key={code}
            type="button"
            title={name}
            onClick={() => toggle(code)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
              blocks.includes(code)
                ? "bg-blue-600 border-blue-500 text-white"
                : "bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500"
            }`}
          >
            {code}
          </button>
        ))}
      </div>
      {blocks.length > 0 && (
        <div className="space-y-1">
          {blocks.map((code, i) => {
            const info = available.find(b => b.code === code) ?? { name: code };
            return (
              <div key={code} className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5">
                <span className="text-xs text-slate-500 shrink-0">&gt;</span>
                <span className="text-xs text-white font-semibold shrink-0">{code === "Any" ? "Any Block" : `${code} Block`}</span>
                <span className="text-xs text-slate-400 flex-1 min-w-0 truncate">{code === "Any" ? "No block preference" : info.name}</span>
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0}
                  className="p-0.5 text-slate-400 hover:text-white disabled:opacity-30"><ChevronUp size={12} /></button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === blocks.length - 1}
                  className="p-0.5 text-slate-400 hover:text-white disabled:opacity-30"><ChevronDown size={12} /></button>
                <button type="button" onClick={() => toggle(code)}
                  className="p-0.5 text-slate-400 hover:text-red-400"><X size={12} /></button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AdminListingsEditor({ listings }: { listings: Listing[] }) {
  const [editId, setEditId] = useState<string | null>(null);
  const [editBlocks, setEditBlocks] = useState<string[]>([]);
  const [editListingType, setEditListingType] = useState<"looking_for_roommate" | "looking_for_room">("looking_for_roommate");
  const [saving, setSaving] = useState(false);
  const [savingTypeId, setSavingTypeId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [localListings, setLocalListings] = useState(listings);
  const [search, setSearch] = useState("");

  function openEdit(l: Listing) {
    setEditId(l.id);
    setEditBlocks(parseBlockCodes(l.locationDescription));
    setEditListingType((l.listingType as "looking_for_roommate" | "looking_for_room") ?? "looking_for_roommate");
  }

  async function saveType(l: Listing, type: "looking_for_roommate" | "looking_for_room") {
    if (savingTypeId) return;
    setSavingTypeId(l.id);
    const res = await fetch(`/api/listings/${l.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingType: type }),
    });
    setSavingTypeId(null);
    if (res.ok) {
      setLocalListings(prev => prev.map(x => x.id === l.id ? { ...x, listingType: type } : x));
    }
  }

  function hostelType(l: Listing): "Men's Hostel" | "Ladies Hostel" | null {
    if (l.roomConfiguration.includes("Men's Hostel")) return "Men's Hostel";
    if (l.roomConfiguration.includes("Ladies Hostel")) return "Ladies Hostel";
    return null;
  }

  async function save(l: Listing) {
    if (editBlocks.length === 0) return;
    setSaving(true);
    const locationDescription = editBlocks[0] === "Any"
      ? "Any Block"
      : editBlocks.map(c => `${c} Block`).join(", ");
    const ht = hostelType(l);
    const acType = l.roomConfiguration.includes("Non-AC") ? "Non-AC" : "AC";
    const blockLabel = editBlocks[0] === "Any" ? "Any Block" : `${editBlocks[0]} Block`;
    const title = ht ? `${acType} Room – ${blockLabel} (${ht})` : l.title;

    const res = await fetch(`/api/listings/${l.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locationDescription, title, listingType: editListingType }),
    });
    setSaving(false);
    if (res.ok) {
      setLocalListings(prev => prev.map(x =>
        x.id === l.id ? { ...x, locationDescription, title, listingType: editListingType } : x
      ));
      setSavedIds(prev => new Set(prev).add(l.id));
      setEditId(null);
    }
  }

  const filtered = localListings.filter(l =>
    !search ||
    l.title.toLowerCase().includes(search.toLowerCase()) ||
    l.ownerAlias.toLowerCase().includes(search.toLowerCase()) ||
    (l.locationDescription ?? "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <input
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="Search by title, alias, or block…"
        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 mb-4"
      />

      <div className="space-y-3">
        {filtered.map((l) => {
          const ht = hostelType(l);
          const isEditing = editId === l.id;
          const wasSaved = savedIds.has(l.id);

          return (
            <div key={l.id} className={`bg-slate-900 border rounded-xl p-4 ${
              wasSaved ? "border-green-800" : "border-slate-800"
            }`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded border ${
                      ht === "Men's Hostel"
                        ? "bg-blue-950 text-blue-300 border-blue-900"
                        : ht === "Ladies Hostel"
                        ? "bg-pink-950 text-pink-300 border-pink-900"
                        : "bg-slate-800 text-slate-400 border-slate-700"
                    }`}>
                      {ht ?? "Unknown"}
                    </span>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded border ${
                      l.listingType === "looking_for_room"
                        ? "bg-orange-950 text-orange-300 border-orange-900"
                        : "bg-teal-950 text-teal-300 border-teal-900"
                    }`}>
                      {l.listingType === "looking_for_room" ? "Needs Room" : "Needs Roommate"}
                    </span>
                    {!l.isActive && (
                      <span className="text-xs px-2 py-0.5 rounded border bg-slate-800 text-slate-500 border-slate-700">
                        Inactive
                      </span>
                    )}
                    {wasSaved && (
                      <span className="text-xs text-green-400 flex items-center gap-1">
                        <Check size={11} /> Saved
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-white truncate">{l.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    <span className="text-slate-400">{l.ownerAlias}</span>
                    {l.ownerCounsellingRank != null && (
                      <span className="ml-1.5 text-fuchsia-400 font-medium">Rank {l.ownerCounsellingRank}</span>
                    )}
                    {l.ownerCounsellingRank == null && l.ownerCgpa != null && (
                      <span className="ml-1.5 text-violet-400 font-medium">{l.ownerCgpa.toFixed(2)} GPA</span>
                    )}
                    {" · "}
                    {l.bedsFilled}/{l.bedsTotal} beds
                    {" · "}
                    <span className={l.locationDescription ? "text-slate-300" : "text-red-400"}>
                      {(l.locationDescription ?? "no location").split(", ").join(" > ")}
                    </span>
                  </p>
                  {l.description && (
                    <p className="text-xs text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">{l.description}</p>
                  )}
                  {/* Quick-assign type buttons */}
                  <div className="flex gap-2 mt-2.5">
                    <button
                      type="button"
                      disabled={savingTypeId === l.id}
                      onClick={() => saveType(l, "looking_for_roommate")}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                        l.listingType === "looking_for_roommate"
                          ? "bg-teal-600 border-teal-500 text-white"
                          : "bg-slate-800 border-slate-700 text-slate-400 hover:border-teal-700 hover:text-teal-300"
                      }`}
                    >
                      Needs Roommate
                    </button>
                    <button
                      type="button"
                      disabled={savingTypeId === l.id}
                      onClick={() => saveType(l, "looking_for_room")}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                        l.listingType === "looking_for_room"
                          ? "bg-orange-600 border-orange-500 text-white"
                          : "bg-slate-800 border-slate-700 text-slate-400 hover:border-orange-700 hover:text-orange-300"
                      }`}
                    >
                      Needs Room
                    </button>
                    {savingTypeId === l.id && (
                      <span className="text-[11px] text-slate-500 self-center">Saving…</span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => isEditing ? setEditId(null) : openEdit(l)}
                  className="shrink-0 p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-400 hover:text-white hover:border-slate-500 transition-colors"
                >
                  <Pencil size={14} />
                </button>
              </div>

              {isEditing && (
                <div className="mt-4 pt-4 border-t border-slate-800 space-y-3">
                  <p className="text-xs text-slate-400">
                    Select blocks for this listing (first = shown in title):
                  </p>
                  <BlockPicker
                    hostelType={ht}
                    blocks={editBlocks}
                    onChange={setEditBlocks}
                  />
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => setEditId(null)}
                      className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-300 hover:border-slate-500 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => save(l)}
                      disabled={saving || editBlocks.length === 0}
                      className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50 transition-colors"
                    >
                      {saving ? "Saving…" : "Save"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <p className="text-slate-500 text-sm text-center py-8">No listings match.</p>
        )}
      </div>
    </>
  );
}
