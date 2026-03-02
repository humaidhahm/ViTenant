"use client";
import { useState } from "react";
import {
  Building2,
  Bed,
  Utensils,
  Shirt,
  Zap,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Users,
  Info,
  IndianRupee,
} from "lucide-react";

// ─── Data ──────────────────────────────────────────────────────────────────────

type BedOption  = { beds: number; priceINR: { veg: number | null; nonVeg: number | null; special: number | null } };
type HostelBlock = {
  code: string;
  fullName: string;
  gender: "men" | "ladies";
  acType: "AC" | "Non-AC" | "AC & Non-AC";
  bedTypes: number[];
  bunker: "Bunker" | "Non-Bunker" | "Both";
  chotaDhobi: boolean;
  mess: string | null;
  note?: string;
  hostelDekhoUrl?: string;
  pricing?: BedOption[];
};

const BLOCKS: HostelBlock[] = [
  // --------------- MEN'S ---------------
  {
    code: "A", fullName: "Albert Einstein Block", gender: "men",
    acType: "AC", bedTypes: [2, 3], bunker: "Bunker", chotaDhobi: false,
    mess: null,
    hostelDekhoUrl: "https://hosteldekho.app",
  },
  {
    code: "B", fullName: "Swami Vivekananda Block", gender: "men",
    acType: "AC & Non-AC", bedTypes: [3], bunker: "Bunker", chotaDhobi: false,
    mess: null,
    hostelDekhoUrl: "https://hosteldekho.app/hostel/6031d38a-3dd6-4690-9547-2f2a88a5913e",
  },
  {
    code: "BX", fullName: "Swami Vivekananda Block (B Annex)", gender: "men",
    acType: "AC & Non-AC", bedTypes: [4, 6], bunker: "Bunker", chotaDhobi: false,
    mess: null,
    hostelDekhoUrl: "https://hosteldekho.app/hostel/41c23290-762d-4846-acb2-a1d861c42975",
  },
  {
    code: "C", fullName: "Rabindranath Tagore Block", gender: "men",
    acType: "Non-AC", bedTypes: [2, 4], bunker: "Bunker", chotaDhobi: true,
    mess: "SELVIS CATERING PVT. LTD. (Non-Veg & Special)",
    hostelDekhoUrl: "https://hosteldekho.app/hostel/7ad13a86-e478-42d0-bdcb-26faeb2a6577",
    pricing: [
      { beds: 2, priceINR: { veg: 131100, nonVeg: 140600, special: 152500 } },
      { beds: 4, priceINR: { veg: 117500, nonVeg: 127000, special: 138900 } },
    ],
  },
  {
    code: "D", fullName: "Nelson Mandela Block", gender: "men",
    acType: "AC & Non-AC", bedTypes: [3, 4], bunker: "Bunker", chotaDhobi: false,
    mess: null,
    hostelDekhoUrl: "https://hosteldekho.app",
  },
  {
    code: "DX", fullName: "Nelson Mandela Block (D Annex)", gender: "men",
    acType: "AC & Non-AC", bedTypes: [3, 4], bunker: "Bunker", chotaDhobi: false,
    mess: null,
    hostelDekhoUrl: "https://hosteldekho.app/hostel/c8c3a2c8-f4d5-4eb8-93b0-41ce6a895504",
    pricing: [
      { beds: 3, priceINR: { veg: 158200, nonVeg: 167700, special: 179600 } },
      { beds: 4, priceINR: { veg: 145300, nonVeg: 154800, special: 166700 } },
    ],
  },
  {
    code: "E", fullName: "Sir C.V. Raman Block", gender: "men",
    acType: "Non-AC", bedTypes: [2], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    note: "No in-block mess. Students assigned to nearby blocks.",
    hostelDekhoUrl: "https://hosteldekho.app/hostel/20e5f869-942d-4797-a03c-c3c88059c51f",
    pricing: [
      { beds: 2, priceINR: { veg: 131100, nonVeg: 140600, special: 152500 } },
    ],
  },
  {
    code: "F", fullName: "Ramanujam Block", gender: "men",
    acType: "AC", bedTypes: [2, 4, 6], bunker: "Bunker", chotaDhobi: true,
    mess: "GRACE CATERERS (Veg & Special) + ANNAI ARAVINDHAR CATERERS (Non-Veg)",
    hostelDekhoUrl: "https://hosteldekho.app/hostel/1a51fe62-c3f5-4219-b069-a95ddbb9f6c1",
    pricing: [
      { beds: 2, priceINR: { veg: 165000, nonVeg: 174500, special: 186400 } },
      { beds: 4, priceINR: { veg: 145300, nonVeg: 154800, special: 166700 } },
      { beds: 6, priceINR: { veg: 136800, nonVeg: 146300, special: 158200 } },
    ],
  },
  {
    code: "G", fullName: "Socrates Block", gender: "men",
    acType: "AC & Non-AC", bedTypes: [1, 4], bunker: "Bunker", chotaDhobi: true,
    mess: "RSM CATERERS (Veg & Special)",
    hostelDekhoUrl: "https://hosteldekho.app/hostel/091e0b55-4be7-4c82-86bd-ff03d893d4ea",
    pricing: [
      { beds: 1, priceINR: { veg: 198900, nonVeg: 208400, special: 220300 } },
      { beds: 4, priceINR: { veg: 145300, nonVeg: 154800, special: 166700 } },
    ],
  },
  {
    code: "H", fullName: "John F. Kennedy Block", gender: "men",
    acType: "AC & Non-AC", bedTypes: [1, 3, 6], bunker: "Non-Bunker", chotaDhobi: false,
    mess: null,
    hostelDekhoUrl: "https://hosteldekho.app/hostel/d49f7042-7892-459a-91c0-275f7bf56d2c",
    pricing: [
      { beds: 1, priceINR: { veg: 198900, nonVeg: 208400, special: 220300 } },
      { beds: 3, priceINR: { veg: 158200, nonVeg: 167700, special: 179600 } },
      { beds: 6, priceINR: { veg: 136800, nonVeg: 146300, special: 158200 } },
    ],
  },
  {
    code: "J", fullName: "John F. Kennedy Block (J Wing)", gender: "men",
    acType: "AC", bedTypes: [2, 3], bunker: "Non-Bunker", chotaDhobi: false,
    mess: null,
    hostelDekhoUrl: "https://hosteldekho.app",
  },
  {
    code: "K", fullName: "Dr. Sarvepalli Radhakrishnan Block", gender: "men",
    acType: "AC", bedTypes: [4, 6], bunker: "Bunker", chotaDhobi: false,
    mess: "ZENITH MESS (Veg, Non-Veg & Special)",
    hostelDekhoUrl: "https://hosteldekho.app/hostel/0a50bd30-39e0-4ca1-bf76-e31208392976",
    pricing: [
      { beds: 4, priceINR: { veg: 145300, nonVeg: 154800, special: 166700 } },
      { beds: 6, priceINR: { veg: 136800, nonVeg: 146300, special: 158200 } },
    ],
  },
  {
    code: "L", fullName: "Netaji Subhas Chandra Bose Block", gender: "men",
    acType: "AC", bedTypes: [2, 3, 4, 6], bunker: "Non-Bunker", chotaDhobi: true,
    mess: "SHREE RAJA RAJESHWARI CATERING (Veg, Non-Veg & Special)",
    hostelDekhoUrl: "https://hosteldekho.app/hostel/a093249a-9b93-443b-b5fc-bfec9ba583c0",
    pricing: [
      { beds: 2, priceINR: { veg: 165000, nonVeg: 174500, special: 186400 } },
      { beds: 3, priceINR: { veg: 158200, nonVeg: 167700, special: 179600 } },
      { beds: 4, priceINR: { veg: 145300, nonVeg: 154800, special: 166700 } },
      { beds: 6, priceINR: { veg: 136800, nonVeg: 146300, special: 158200 } },
    ],
  },
  {
    code: "M", fullName: "Quaid-E-Millat Muhammad Ismail Block", gender: "men",
    acType: "AC", bedTypes: [2, 3, 6], bunker: "Both", chotaDhobi: true,
    mess: "DARLING Mess (located in P Block)",
    hostelDekhoUrl: "https://hosteldekho.app/hostel/60a95663-cfe8-474b-9b62-af5397a4ca1e",
    pricing: [
      { beds: 2, priceINR: { veg: 165000, nonVeg: 174500, special: 186400 } },
      { beds: 3, priceINR: { veg: 158200, nonVeg: 167700, special: 179600 } },
      { beds: 6, priceINR: { veg: 136800, nonVeg: 146300, special: 158200 } },
    ],
  },
  {
    code: "R", fullName: "Muthamizh Arignar Kalaignar M. Karunanidhi Block", gender: "men",
    acType: "AC", bedTypes: [2, 3, 4], bunker: "Non-Bunker", chotaDhobi: false,
    mess: "FUSION FOODS CATERING PVT. LTD. (Special Mess)",
    note: "Premium block — higher pricing than standard AC blocks.",
    hostelDekhoUrl: "https://hosteldekho.app/hostel/74a94941-d3d9-4b3c-a128-b537f2d189f8",
    pricing: [
      { beds: 2, priceINR: { veg: 223600, nonVeg: 233100, special: 245000 } },
      { beds: 3, priceINR: { veg: 210300, nonVeg: 219800, special: 231700 } },
      { beds: 4, priceINR: { veg: 199900, nonVeg: 209400, special: 221300 } },
    ],
  },
  {
    code: "T", fullName: "Jagdish Chandra Bose Block", gender: "men",
    acType: "AC", bedTypes: [2, 3, 4], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    hostelDekhoUrl: "https://hosteldekho.app/hostel/7d26f4fc-8e63-407e-9706-8105a26114c7",
    pricing: [
      { beds: 2, priceINR: { veg: 165000, nonVeg: 174500, special: 186400 } },
      { beds: 3, priceINR: { veg: 158200, nonVeg: 167700, special: 179600 } },
      { beds: 4, priceINR: { veg: 145300, nonVeg: 154800, special: 166700 } },
    ],
  },
  // --------------- LADIES' ---------------
  {
    code: "A", fullName: "A Block (Ladies)", gender: "ladies",
    acType: "AC", bedTypes: [2, 3, 4], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    hostelDekhoUrl: "https://hosteldekho.app",
  },
  {
    code: "B", fullName: "B Block (Ladies)", gender: "ladies",
    acType: "AC", bedTypes: [2, 3, 4], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    hostelDekhoUrl: "https://hosteldekho.app",
  },
  {
    code: "C", fullName: "C Block (Ladies)", gender: "ladies",
    acType: "AC", bedTypes: [2, 3, 4], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    hostelDekhoUrl: "https://hosteldekho.app",
  },
  {
    code: "D", fullName: "D Block (Ladies)", gender: "ladies",
    acType: "AC", bedTypes: [2, 3, 4], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    hostelDekhoUrl: "https://hosteldekho.app",
  },
  {
    code: "E", fullName: "E Block (Ladies)", gender: "ladies",
    acType: "AC", bedTypes: [2, 3, 4], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    hostelDekhoUrl: "https://hosteldekho.app",
  },
  {
    code: "F", fullName: "F Block (Ladies)", gender: "ladies",
    acType: "AC", bedTypes: [2, 3, 4], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    hostelDekhoUrl: "https://hosteldekho.app",
  },
  {
    code: "H", fullName: "H Block (Ladies)", gender: "ladies",
    acType: "AC", bedTypes: [2, 3, 4], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    hostelDekhoUrl: "https://hosteldekho.app",
  },
  {
    code: "J", fullName: "J Block (Ladies)", gender: "ladies",
    acType: "AC", bedTypes: [2, 3, 4], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    hostelDekhoUrl: "https://hosteldekho.app",
  },
  {
    code: "S", fullName: "Abdul Kalam Block", gender: "ladies",
    acType: "AC", bedTypes: [2, 3, 4], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    hostelDekhoUrl: "https://hosteldekho.app/hostel/3aaea435-5231-4006-820d-60c64a0b1e24",
    pricing: [
      { beds: 2, priceINR: { veg: 165000, nonVeg: 174500, special: 186400 } },
      { beds: 3, priceINR: { veg: 158200, nonVeg: 167700, special: 179600 } },
      { beds: 4, priceINR: { veg: 145300, nonVeg: 154800, special: 166700 } },
    ],
  },
];

// ─── Helpers ────────────────────────────────────────────────────────────────────

function fmt(n: number | null) {
  if (n == null) return "N/A";
  return "₹" + n.toLocaleString("en-IN");
}

function ACBadge({ type }: { type: HostelBlock["acType"] }) {
  if (type === "AC") return <span className="bg-blue-900/50 border border-blue-700/50 text-blue-300 text-[9px] font-bold px-1.5 py-0.5 rounded">AC</span>;
  if (type === "Non-AC") return <span className="bg-slate-700/50 border border-slate-600 text-slate-300 text-[9px] font-bold px-1.5 py-0.5 rounded">Non-AC</span>;
  return (
    <span className="flex gap-1">
      <span className="bg-blue-900/50 border border-blue-700/50 text-blue-300 text-[9px] font-bold px-1.5 py-0.5 rounded">AC</span>
      <span className="bg-slate-700/50 border border-slate-600 text-slate-300 text-[9px] font-bold px-1.5 py-0.5 rounded">Non-AC</span>
    </span>
  );
}

// ─── Block Card ─────────────────────────────────────────────────────────────────

function BlockCard({ block }: { block: HostelBlock }) {
  const [showPricing, setShowPricing] = useState(false);

  return (
    <div className="bg-slate-900/80 border border-slate-700/60 rounded-xl p-4 flex flex-col gap-3 hover:border-slate-600 transition-colors">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="shrink-0 w-11 h-11 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center">
          <span className="text-white font-bold text-sm">{block.code}</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-white font-semibold text-sm leading-tight">{block.fullName}</p>
          <p className="text-slate-500 text-[10px] mt-0.5">{block.code} Block</p>
        </div>
        <ACBadge type={block.acType} />
      </div>

      {/* Chips row */}
      <div className="flex flex-wrap gap-1.5">
        {block.bedTypes.map(b => (
          <span key={b} className="flex items-center gap-1 bg-slate-800/70 border border-slate-700/50 rounded px-2 py-0.5 text-[10px] text-slate-300">
            <Bed className="w-2.5 h-2.5 text-slate-400" />{b}-bed
          </span>
        ))}
        <span className="flex items-center gap-1 bg-slate-800/70 border border-slate-700/50 rounded px-2 py-0.5 text-[10px] text-slate-300">
          <Zap className="w-2.5 h-2.5 text-yellow-400" />{block.bunker}
        </span>
      </div>

      {/* Amenities */}
      <div className="flex gap-3 text-[10px]">
        <span className={`flex items-center gap-1 ${block.chotaDhobi ? "text-emerald-400" : "text-slate-500"}`}>
          {block.chotaDhobi ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
          Chota Dhobi
        </span>
        <span className={`flex items-center gap-1 ${block.mess ? "text-orange-400" : "text-slate-500"}`}>
          {block.mess ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
          In-block Mess
        </span>
      </div>

      {/* Mess name */}
      {block.mess && (
        <div className="flex items-start gap-1.5 text-[10px] text-orange-300/80 bg-orange-950/20 border border-orange-900/30 rounded-lg px-2.5 py-2">
          <Utensils className="w-3 h-3 shrink-0 mt-0.5 text-orange-400" />
          {block.mess}
        </div>
      )}

      {/* Note */}
      {block.note && (
        <div className="flex items-start gap-1.5 text-[10px] text-slate-400 bg-slate-800/40 border border-slate-700/40 rounded-lg px-2.5 py-2">
          <Info className="w-3 h-3 shrink-0 mt-0.5 text-slate-500" />
          {block.note}
        </div>
      )}

      {/* Pricing toggle */}
      {block.pricing && block.pricing.length > 0 && (
        <div>
          <button
            onClick={() => setShowPricing(p => !p)}
            className="w-full flex items-center justify-between text-[10px] text-slate-400 hover:text-slate-200 bg-slate-800/40 border border-slate-700/40 rounded-lg px-2.5 py-1.5 transition-colors"
          >
            <span className="flex items-center gap-1.5"><IndianRupee className="w-3 h-3" />Pricing (prev. year)</span>
            <span className="text-slate-600">{showPricing ? "▲ hide" : "▼ show"}</span>
          </button>
          {showPricing && (
            <div className="mt-1.5 rounded-lg overflow-hidden border border-slate-700/40 text-[10px]">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-800/70 text-slate-400">
                    <th className="text-left px-2.5 py-1.5 font-medium">Beds</th>
                    <th className="text-right px-2 py-1.5 font-medium">Veg</th>
                    <th className="text-right px-2 py-1.5 font-medium">Non-Veg</th>
                    <th className="text-right px-2.5 py-1.5 font-medium">Special</th>
                  </tr>
                </thead>
                <tbody>
                  {block.pricing.map((p, i) => (
                    <tr key={i} className="border-t border-slate-700/40 hover:bg-slate-800/30">
                      <td className="px-2.5 py-1.5 text-slate-300 font-semibold">{p.beds}-bed</td>
                      <td className="px-2 py-1.5 text-right text-slate-300">{fmt(p.priceINR.veg)}</td>
                      <td className="px-2 py-1.5 text-right text-slate-300">{fmt(p.priceINR.nonVeg)}</td>
                      <td className="px-2.5 py-1.5 text-right text-slate-300">{fmt(p.priceINR.special)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* HostelDekho link */}
      {block.hostelDekhoUrl && block.hostelDekhoUrl !== "https://hosteldekho.app" && (
        <a
          href={block.hostelDekhoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-[10px] text-slate-500 hover:text-slate-300 transition-colors mt-auto"
        >
          <ExternalLink className="w-3 h-3" />View on HostelDekho
        </a>
      )}
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────────

export default function HostelInfoPage() {
  const [tab, setTab] = useState<"men" | "ladies">("men");
  const [search, setSearch] = useState("");

  const list = BLOCKS.filter(b => {
    if (b.gender !== tab) return false;
    const q = search.toLowerCase();
    return (
      b.code.toLowerCase().includes(q) ||
      b.fullName.toLowerCase().includes(q) ||
      (b.mess ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <main className="min-h-screen bg-black text-white pt-28 pb-16 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Hero */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Building2 className="w-7 h-7 text-teal-400" />
            <h1 className="text-2xl font-bold text-white">Hostel Info</h1>
          </div>
          <p className="text-slate-400 text-sm max-w-xl">
            Block-by-block information for VIT Chennai hostels — AC type, bed options, mess caterers, chota dhobi, and pricing.
          </p>
          <a
            href="https://hosteldekho.app"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 mt-2 text-xs text-slate-500 hover:text-slate-300 transition-colors"
          >
            <ExternalLink className="w-3 h-3" />Data sourced from HostelDekho.app — prices are from previous year
          </a>
        </div>

        {/* Tabs + Search */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="flex bg-slate-900 border border-slate-700 rounded-xl p-1 gap-1 shrink-0">
            <button
              onClick={() => setTab("men")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${tab === "men" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}
            >
              <Users className="w-4 h-4" />Men&apos;s Hostel
            </button>
            <button
              onClick={() => setTab("ladies")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${tab === "ladies" ? "bg-pink-600 text-white" : "text-slate-400 hover:text-white"}`}
            >
              <Users className="w-4 h-4" />Ladies&apos; Hostel
            </button>
          </div>
          <input
            type="text"
            placeholder="Search by block code or name…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-slate-500"
          />
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 mb-6 text-[10px] text-slate-500">
          <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-emerald-400" />Available</span>
          <span className="flex items-center gap-1"><XCircle className="w-3 h-3 text-slate-500" />Not available / info missing</span>
          <span className="flex items-center gap-1"><Shirt className="w-3 h-3 text-slate-400" />Chota Dhobi = in-block laundry service</span>
        </div>

        {/* Grid */}
        {list.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-16">No blocks match your search.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {list.map(b => <BlockCard key={b.code + b.gender} block={b} />)}
          </div>
        )}

        {/* Footer note */}
        <p className="text-center text-xs text-slate-600 mt-10">
          Pricing shown is for the previous academic year and may not reflect current fees.{" "}
          <a href="https://hosteldekho.app" target="_blank" rel="noopener noreferrer" className="underline hover:text-slate-400">
            View on HostelDekho
          </a>{" "}
          for floor plans and room reviews.
        </p>
      </div>
    </main>
  );
}
