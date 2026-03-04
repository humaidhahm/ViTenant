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
  Users,
  Info,
  IndianRupee,
  DollarSign,
} from "lucide-react";

// ─── Data ──────────────────────────────────────────────────────────────────────

type BedOption  = { beds: number; priceINR: { veg: number | null; nonVeg: number | null; special: number | null }; priceUSD?: { veg: number | null; nonVeg: number | null; special: number | null } };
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
  pricing?: BedOption[];
};

const BLOCKS: HostelBlock[] = [
  // --------------- MEN'S ---------------
  {
    code: "A", fullName: "Albert Einstein Block", gender: "men",
    acType: "AC", bedTypes: [2, 3], bunker: "Bunker", chotaDhobi: false,
    mess: null,
  },
  {
    code: "B", fullName: "Swami Vivekananda Block", gender: "men",
    acType: "AC & Non-AC", bedTypes: [3], bunker: "Bunker", chotaDhobi: false,
    mess: null,
  },
  {
    code: "BX", fullName: "Swami Vivekananda Block (B Annex)", gender: "men",
    acType: "AC & Non-AC", bedTypes: [4, 6], bunker: "Bunker", chotaDhobi: false,
    mess: null,
  },
  {
    code: "C", fullName: "Rabindranath Tagore Block", gender: "men",
    acType: "Non-AC", bedTypes: [2, 4], bunker: "Bunker", chotaDhobi: true,
    mess: "SELVIS CATERING PVT. LTD. (Non-Veg & Special)",
    pricing: [
      { beds: 2, priceINR: { veg: 131100, nonVeg: 140600, special: 152500 } },
      { beds: 4, priceINR: { veg: 117500, nonVeg: 127000, special: 138900 } },
    ],
  },
  {
    code: "D", fullName: "Nelson Mandela Block", gender: "men",
    acType: "AC & Non-AC", bedTypes: [3, 4], bunker: "Bunker", chotaDhobi: false,
    mess: null,
  },
  {
    code: "DX", fullName: "Nelson Mandela Block (D Annex)", gender: "men",
    acType: "AC & Non-AC", bedTypes: [3, 4], bunker: "Bunker", chotaDhobi: false,
    mess: null,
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
    pricing: [
      { beds: 2, priceINR: { veg: 131100, nonVeg: 140600, special: 152500 } },
    ],
  },
  {
    code: "F", fullName: "Ramanujam Block", gender: "men",
    acType: "AC", bedTypes: [2, 4, 6], bunker: "Bunker", chotaDhobi: true,
    mess: "GRACE CATERERS (Veg & Special) + ANNAI ARAVINDHAR CATERERS (Non-Veg)",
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
    pricing: [
      { beds: 1, priceINR: { veg: 198900, nonVeg: 208400, special: 220300 } },
      { beds: 4, priceINR: { veg: 145300, nonVeg: 154800, special: 166700 } },
    ],
  },
  {
    code: "H", fullName: "John F. Kennedy Block", gender: "men",
    acType: "AC & Non-AC", bedTypes: [1, 3, 6], bunker: "Non-Bunker", chotaDhobi: false,
    mess: null,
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
  },
  {
    code: "K", fullName: "Dr. Sarvepalli Radhakrishnan Block", gender: "men",
    acType: "AC", bedTypes: [4, 6], bunker: "Bunker", chotaDhobi: false,
    mess: "ZENITH MESS (Veg, Non-Veg & Special)",
    pricing: [
      { beds: 4, priceINR: { veg: 145300, nonVeg: 154800, special: 166700 } },
      { beds: 6, priceINR: { veg: 136800, nonVeg: 146300, special: 158200 } },
    ],
  },
  {
    code: "L", fullName: "Netaji Subhas Chandra Bose Block", gender: "men",
    acType: "AC", bedTypes: [2, 3, 4, 6], bunker: "Non-Bunker", chotaDhobi: true,
    mess: "SHREE RAJA RAJESHWARI CATERING (Veg, Non-Veg & Special)",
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
    pricing: [
      { beds: 2, priceINR: { veg: 223600, nonVeg: 233100, special: 245000 } },
      { beds: 3, priceINR: { veg: 210300, nonVeg: 219800, special: 231700 } },
      { beds: 4, priceINR: { veg: 199900, nonVeg: 209400, special: 221300 } },
    ],
  },
  {
    code: "T", fullName: "Jagdish Chandra Bose Block", gender: "men",
    acType: "AC", bedTypes: [2, 3, 4], bunker: "Non-Bunker", chotaDhobi: true,
    mess: "GRACE-P CATERERS (Veg) + GRACE NON-VEG CATERERS (Non-Veg) + GRACE-SPECIAL CATERERS (Special)",
    pricing: [
      { beds: 2, priceINR: { veg: 165000, nonVeg: 174500, special: 186400 } },
      { beds: 3, priceINR: { veg: 158200, nonVeg: 167700, special: 179600 } },
      { beds: 4, priceINR: { veg: 145300, nonVeg: 154800, special: 166700 } },
    ],
  },
  {
    code: "S", fullName: "S Block (Men's)", gender: "men",
    acType: "AC", bedTypes: [2, 3, 4], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    pricing: [
      { beds: 2, priceINR: { veg: 165000, nonVeg: 174500, special: 186400 } },
      { beds: 3, priceINR: { veg: 158200, nonVeg: 167700, special: 179600 } },
      { beds: 4, priceINR: { veg: 145300, nonVeg: 154800, special: 166700 } },
    ],
  },
  // --------------- LADIES' ---------------
  // Standard AC ladies blocks — pricing from LH Fee Sheet 2026-27
  {
    code: "A", fullName: "A Block (Ladies)", gender: "ladies",
    acType: "AC", bedTypes: [2, 4, 6], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    pricing: [
      { beds: 2, priceINR: { veg: 177500, nonVeg: 187700, special: 200400 }, priceUSD: { veg: 2330, nonVeg: 2450, special: 2590 } },
      { beds: 4, priceINR: { veg: 156300, nonVeg: 166500, special: 179200 }, priceUSD: { veg: 2030, nonVeg: 2150, special: 2290 } },
      { beds: 6, priceINR: { veg: 147100, nonVeg: 157300, special: 170000 }, priceUSD: { veg: 1890, nonVeg: 2010, special: 2150 } },
    ],
  },
  {
    code: "B", fullName: "B Block (Ladies)", gender: "ladies",
    acType: "AC", bedTypes: [2, 4, 6], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    pricing: [
      { beds: 2, priceINR: { veg: 177500, nonVeg: 187700, special: 200400 }, priceUSD: { veg: 2330, nonVeg: 2450, special: 2590 } },
      { beds: 4, priceINR: { veg: 156300, nonVeg: 166500, special: 179200 }, priceUSD: { veg: 2030, nonVeg: 2150, special: 2290 } },
      { beds: 6, priceINR: { veg: 147100, nonVeg: 157300, special: 170000 }, priceUSD: { veg: 1890, nonVeg: 2010, special: 2150 } },
    ],
  },
  {
    code: "C", fullName: "C Block (Ladies)", gender: "ladies",
    acType: "AC", bedTypes: [2, 4, 6], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    pricing: [
      { beds: 2, priceINR: { veg: 177500, nonVeg: 187700, special: 200400 }, priceUSD: { veg: 2330, nonVeg: 2450, special: 2590 } },
      { beds: 4, priceINR: { veg: 156300, nonVeg: 166500, special: 179200 }, priceUSD: { veg: 2030, nonVeg: 2150, special: 2290 } },
      { beds: 6, priceINR: { veg: 147100, nonVeg: 157300, special: 170000 }, priceUSD: { veg: 1890, nonVeg: 2010, special: 2150 } },
    ],
  },
  {
    code: "D", fullName: "D Block (Ladies)", gender: "ladies",
    acType: "AC", bedTypes: [2, 4, 6], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    pricing: [
      { beds: 2, priceINR: { veg: 177500, nonVeg: 187700, special: 200400 }, priceUSD: { veg: 2330, nonVeg: 2450, special: 2590 } },
      { beds: 4, priceINR: { veg: 156300, nonVeg: 166500, special: 179200 }, priceUSD: { veg: 2030, nonVeg: 2150, special: 2290 } },
      { beds: 6, priceINR: { veg: 147100, nonVeg: 157300, special: 170000 }, priceUSD: { veg: 1890, nonVeg: 2010, special: 2150 } },
    ],
  },
  {
    code: "E", fullName: "E Block (Ladies)", gender: "ladies",
    acType: "AC", bedTypes: [2, 4, 6], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    pricing: [
      { beds: 2, priceINR: { veg: 177500, nonVeg: 187700, special: 200400 }, priceUSD: { veg: 2330, nonVeg: 2450, special: 2590 } },
      { beds: 4, priceINR: { veg: 156300, nonVeg: 166500, special: 179200 }, priceUSD: { veg: 2030, nonVeg: 2150, special: 2290 } },
      { beds: 6, priceINR: { veg: 147100, nonVeg: 157300, special: 170000 }, priceUSD: { veg: 1890, nonVeg: 2010, special: 2150 } },
    ],
  },
  {
    code: "F", fullName: "F Block (Ladies)", gender: "ladies",
    acType: "AC", bedTypes: [2, 4, 6], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    pricing: [
      { beds: 2, priceINR: { veg: 177500, nonVeg: 187700, special: 200400 }, priceUSD: { veg: 2330, nonVeg: 2450, special: 2590 } },
      { beds: 4, priceINR: { veg: 156300, nonVeg: 166500, special: 179200 }, priceUSD: { veg: 2030, nonVeg: 2150, special: 2290 } },
      { beds: 6, priceINR: { veg: 147100, nonVeg: 157300, special: 170000 }, priceUSD: { veg: 1890, nonVeg: 2010, special: 2150 } },
    ],
  },
  {
    code: "H", fullName: "H Block (Ladies)", gender: "ladies",
    acType: "AC", bedTypes: [2, 4, 6], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    pricing: [
      { beds: 2, priceINR: { veg: 177500, nonVeg: 187700, special: 200400 }, priceUSD: { veg: 2330, nonVeg: 2450, special: 2590 } },
      { beds: 4, priceINR: { veg: 156300, nonVeg: 166500, special: 179200 }, priceUSD: { veg: 2030, nonVeg: 2150, special: 2290 } },
      { beds: 6, priceINR: { veg: 147100, nonVeg: 157300, special: 170000 }, priceUSD: { veg: 1890, nonVeg: 2010, special: 2150 } },
    ],
  },
  {
    code: "J", fullName: "J Block (Ladies)", gender: "ladies",
    acType: "AC", bedTypes: [2, 4, 6], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    pricing: [
      { beds: 2, priceINR: { veg: 177500, nonVeg: 187700, special: 200400 }, priceUSD: { veg: 2330, nonVeg: 2450, special: 2590 } },
      { beds: 4, priceINR: { veg: 156300, nonVeg: 166500, special: 179200 }, priceUSD: { veg: 2030, nonVeg: 2150, special: 2290 } },
      { beds: 6, priceINR: { veg: 147100, nonVeg: 157300, special: 170000 }, priceUSD: { veg: 1890, nonVeg: 2010, special: 2150 } },
    ],
  },
  // S Block — Deluxe AC rooms per LH Fee Sheet 2026-27
  {
    code: "S", fullName: "Abdul Kalam Block (S Block Deluxe)", gender: "ladies",
    acType: "AC", bedTypes: [2, 3, 4, 6], bunker: "Non-Bunker", chotaDhobi: true,
    mess: null,
    note: "Deluxe block — higher pricing than standard AC ladies blocks.",
    pricing: [
      { beds: 2, priceINR: { veg: 211900, nonVeg: 222100, special: 234800 }, priceUSD: { veg: 2830, nonVeg: 2950, special: 3090 } },
      { beds: 3, priceINR: { veg: 196600, nonVeg: 206800, special: 219500 }, priceUSD: { veg: 2610, nonVeg: 2730, special: 2870 } },
      { beds: 4, priceINR: { veg: 180000, nonVeg: 190200, special: 202900 }, priceUSD: { veg: 2370, nonVeg: 2490, special: 2630 } },
      { beds: 6, priceINR: { veg: 168300, nonVeg: 178500, special: 191200 }, priceUSD: { veg: 2200, nonVeg: 2320, special: 2460 } },
    ],
  },
];

// ─── Helpers ────────────────────────────────────────────────────────────────────

function fmt(n: number | null) {
  if (n == null) return "N/A";
  return "₹" + n.toLocaleString("en-IN");
}

function fmtUSD(n: number | null) {
  if (n == null) return "N/A";
  return "$" + n.toLocaleString("en-US");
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
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const hasUSD = block.pricing?.some(p => p.priceUSD);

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
            <span className="flex items-center gap-1.5"><IndianRupee className="w-3 h-3" />Pricing (2026-27)</span>
            <span className="text-slate-600">{showPricing ? "▲ hide" : "▼ show"}</span>
          </button>
          {showPricing && (
            <div className="mt-1.5 rounded-lg overflow-hidden border border-slate-700/40 text-[10px]">
              {hasUSD && (
                <div className="flex items-center gap-1 bg-slate-800/50 px-2.5 py-1 border-b border-slate-700/40">
                  <button
                    onClick={() => setCurrency("INR")}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-semibold transition-colors ${
                      currency === "INR" ? "bg-blue-700 text-white" : "text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    <IndianRupee className="w-2.5 h-2.5" />INR
                  </button>
                  <button
                    onClick={() => setCurrency("USD")}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-semibold transition-colors ${
                      currency === "USD" ? "bg-green-700 text-white" : "text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    <DollarSign className="w-2.5 h-2.5" />USD (NRI)
                  </button>
                </div>
              )}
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
                      {currency === "INR" ? (
                        <>
                          <td className="px-2 py-1.5 text-right text-slate-300">{fmt(p.priceINR.veg)}</td>
                          <td className="px-2 py-1.5 text-right text-slate-300">{fmt(p.priceINR.nonVeg)}</td>
                          <td className="px-2.5 py-1.5 text-right text-slate-300">{fmt(p.priceINR.special)}</td>
                        </>
                      ) : (
                        <>
                          <td className="px-2 py-1.5 text-right text-slate-300">{p.priceUSD ? fmtUSD(p.priceUSD.veg) : "N/A"}</td>
                          <td className="px-2 py-1.5 text-right text-slate-300">{p.priceUSD ? fmtUSD(p.priceUSD.nonVeg) : "N/A"}</td>
                          <td className="px-2.5 py-1.5 text-right text-slate-300">{p.priceUSD ? fmtUSD(p.priceUSD.special) : "N/A"}</td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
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
    <main className="min-h-screen bg-transparent text-white pt-28 pb-16 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Hero */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Building2 className="w-7 h-7 text-teal-400" />
            <h1 className="text-2xl font-bold text-white">Hostel Info</h1>
          </div>
          <p className="text-slate-400 text-sm max-w-xl">
            Block-by-block information for VIT Vellore hostels — AC type, bed options, mess caterers, chota dhobi, and pricing.
          </p>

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
          Ladies Hostel pricing reflects the official 2026-27 fee sheet. Men&apos;s Hostel pricing is from the previous academic year.
        </p>
      </div>
    </main>
  );
}
