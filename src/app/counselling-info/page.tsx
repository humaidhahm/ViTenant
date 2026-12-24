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
  AlertTriangle,
} from "lucide-react";

// ─── Types ──────────────────────────────────────────────────────────────────────

type BedOption = {
  beds: number;
  priceINR: { veg: number | null; nonVeg: number | null; special: number | null };
  priceUSD?: { veg: number | null; nonVeg: number | null; special: number | null };
};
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

const MH_STR = [
  {
    sno: 1, block: "A", name: "Albert Einstein Block",
    beds1ac: null, beds1nac: null,
    beds2ac: 4, beds2nac: 38,
    beds3ac: null, beds3nac: null,
    beds4ac: 120, beds4nac: 172,
    beds6ac: null, beds6nac: 96,
    beds8ac: null, beds8nac: null,
    total: 430, year: 1999,
  },
  {
    sno: 2, block: "C", name: "Rabindranath Tagore Block",
    beds1ac: null, beds1nac: null,
    beds2ac: null, beds2nac: 188,
    beds3ac: null, beds3nac: null,
    beds4ac: null, beds4nac: 60,
    beds6ac: null, beds6nac: null,
    beds8ac: null, beds8nac: null,
    total: 248, year: 2005,
  },
  {
    sno: 3, block: "D", name: "Nelson Mandela Block",
    beds1ac: 87, beds1nac: 78,
    beds2ac: null, beds2nac: null,
    beds3ac: null, beds3nac: null,
    beds4ac: null, beds4nac: null,
    beds6ac: null, beds6nac: null,
    beds8ac: null, beds8nac: null,
    total: 165, year: 2004,
  },
  {
    sno: 4, block: "DX", name: "Nelson Mandela Block",
    beds1ac: null, beds1nac: null,
    beds2ac: null, beds2nac: null,
    beds3ac: 126, beds3nac: 21,
    beds4ac: 136, beds4nac: 76,
    beds6ac: null, beds6nac: null,
    beds8ac: null, beds8nac: null,
    total: 359, year: 2008,
  },
  {
    sno: 5, block: "E", name: "Sir C V Raman Block",
    beds1ac: null, beds1nac: null,
    beds2ac: null, beds2nac: 450,
    beds3ac: null, beds3nac: null,
    beds4ac: null, beds4nac: null,
    beds6ac: null, beds6nac: null,
    beds8ac: null, beds8nac: null,
    total: 450, year: 2002,
  },
  {
    sno: 6, block: "F", name: "Ramanujam Block",
    beds1ac: null, beds1nac: null,
    beds2ac: 416, beds2nac: null,
    beds3ac: null, beds3nac: null,
    beds4ac: 44, beds4nac: null,
    beds6ac: 888, beds6nac: null,
    beds8ac: null, beds8nac: null,
    total: 1348, year: 2004,
  },
  {
    sno: 7, block: "G", name: "Socrates Block",
    beds1ac: 83, beds1nac: 107,
    beds2ac: null, beds2nac: null,
    beds3ac: null, beds3nac: null,
    beds4ac: 212, beds4nac: 640,
    beds6ac: null, beds6nac: null,
    beds8ac: null, beds8nac: null,
    total: 1042, year: 2004,
  },
  {
    sno: 8, block: "H", name: "John Kennady Block",
    beds1ac: 201, beds1nac: 120,
    beds2ac: null, beds2nac: null,
    beds3ac: 552, beds3nac: null,
    beds4ac: null, beds4nac: null,
    beds6ac: null, beds6nac: null,
    beds8ac: null, beds8nac: null,
    total: 873, year: 2005,
  },
  {
    sno: 9, block: "J", name: "John Kennady Block",
    beds1ac: 145, beds1nac: 176,
    beds2ac: null, beds2nac: null,
    beds3ac: 552, beds3nac: null,
    beds4ac: null, beds4nac: null,
    beds6ac: null, beds6nac: null,
    beds8ac: null, beds8nac: null,
    total: 873, year: 2005,
  },
  {
    sno: 10, block: "K", name: "Dr Sarvapalli Radhakrishnan Block",
    beds1ac: null, beds1nac: null,
    beds2ac: null, beds2nac: null,
    beds3ac: null, beds3nac: null,
    beds4ac: 160, beds4nac: null,
    beds6ac: 1506, beds6nac: null,
    beds8ac: null, beds8nac: null,
    total: 1666, year: 2008,
  },
  {
    sno: 11, block: "L", name: "Netaji Subash Chandra Bose Block",
    beds1ac: 17, beds1nac: null,
    beds2ac: 640, beds2nac: 12,
    beds3ac: 42, beds3nac: null,
    beds4ac: 140, beds4nac: 4,
    beds6ac: 834, beds6nac: null,
    beds8ac: null, beds8nac: null,
    total: 1689, year: 2009,
  },
  {
    sno: 12, block: "M", name: "Quaid-E-Millat Muhammed Ismail Block",
    beds1ac: null, beds1nac: null,
    beds2ac: 276, beds2nac: null,
    beds3ac: 588, beds3nac: null,
    beds4ac: null, beds4nac: null,
    beds6ac: 504, beds6nac: null,
    beds8ac: null, beds8nac: null,
    total: 1368, year: 2013,
  },
  {
    sno: 13, block: "MX", name: "Quaid-E-Millat Muhammed Ismail Block",
    beds1ac: null, beds1nac: null,
    beds2ac: null, beds2nac: null,
    beds3ac: null, beds3nac: null,
    beds4ac: null, beds4nac: 12,
    beds6ac: null, beds6nac: 42,
    beds8ac: null, beds8nac: null,
    total: 54, year: 2013,
  },
  {
    sno: 14, block: "N", name: "Charles Darwin Block",
    beds1ac: null, beds1nac: null,
    beds2ac: 380, beds2nac: null,
    beds3ac: 687, beds3nac: null,
    beds4ac: null, beds4nac: null,
    beds6ac: 360, beds6nac: null,
    beds8ac: null, beds8nac: null,
    total: 1427, year: 2013,
  },
  {
    sno: 15, block: "P", name: "Sardar Patel Block",
    beds1ac: null, beds1nac: null,
    beds2ac: 54, beds2nac: null,
    beds3ac: null, beds3nac: 6,
    beds4ac: null, beds4nac: 664,
    beds6ac: null, beds6nac: 984,
    beds8ac: null, beds8nac: null,
    total: 1708, year: 2014,
  },
  {
    sno: 16, block: "Q", name: "Vajpayee Block",
    beds1ac: null, beds1nac: null,
    beds2ac: 388, beds2nac: null,
    beds3ac: 279, beds3nac: null,
    beds4ac: 1084, beds4nac: null,
    beds6ac: 528, beds6nac: null,
    beds8ac: 264, beds8nac: null,
    total: 2543, year: 2019,
  },
  {
    sno: 17, block: "R", name: "Muthamizharingnar Kalaignar M Karunanidhi Block",
    beds1ac: null, beds1nac: null,
    beds2ac: 156, beds2nac: null,
    beds3ac: 483, beds3nac: null,
    beds4ac: 732, beds4nac: null,
    beds6ac: null, beds6nac: null,
    beds8ac: null, beds8nac: null,
    total: 1371, year: 2021,
  },
  {
    sno: 18, block: "S", name: "Jagdish Chandra Bose Block",
    beds1ac: null, beds1nac: null,
    beds2ac: 502, beds2nac: null,
    beds3ac: 315, beds3nac: null,
    beds4ac: 1380, beds4nac: null,
    beds6ac: null, beds6nac: null,
    beds8ac: null, beds8nac: null,
    total: 2197, year: 2025,
  },
  {
    sno: 19, block: "T", name: "Dr APJ Abdul Kalam Block",
    beds1ac: null, beds1nac: null,
    beds2ac: 508, beds2nac: null,
    beds3ac: 312, beds3nac: null,
    beds4ac: 1380, beds4nac: null,
    beds6ac: null, beds6nac: null,
    beds8ac: null, beds8nac: null,
    total: 2200, year: 2025,
  },
];

// ─── Block detail + pricing data ───────────────────────────────────────────────

const BLOCKS: HostelBlock[] = [
  // ── Men's ──
  { code: "A",  fullName: "Albert Einstein Block",            gender: "men", acType: "AC",          bedTypes: [2, 3],       bunker: "Bunker",     chotaDhobi: false, mess: null },
  { code: "B",  fullName: "Swami Vivekananda Block",          gender: "men", acType: "AC & Non-AC", bedTypes: [3],          bunker: "Bunker",     chotaDhobi: false, mess: null },
  { code: "BX", fullName: "Swami Vivekananda Block (Annex)",  gender: "men", acType: "AC & Non-AC", bedTypes: [4, 6],       bunker: "Bunker",     chotaDhobi: false, mess: null },
  { code: "C",  fullName: "Rabindranath Tagore Block",        gender: "men", acType: "Non-AC",      bedTypes: [2, 4],       bunker: "Bunker",     chotaDhobi: true,  mess: "SELVIS CATERING PVT. LTD. (Non-Veg & Special)",
    pricing: [
      { beds: 2, priceINR: { veg: 131100, nonVeg: 140600, special: 152500 } },
      { beds: 4, priceINR: { veg: 117500, nonVeg: 127000, special: 138900 } },
    ],
  },
  { code: "D",  fullName: "Nelson Mandela Block",             gender: "men", acType: "AC & Non-AC", bedTypes: [3, 4],       bunker: "Bunker",     chotaDhobi: false, mess: null },
  { code: "DX", fullName: "Nelson Mandela Block (Annex)",     gender: "men", acType: "AC & Non-AC", bedTypes: [3, 4],       bunker: "Bunker",     chotaDhobi: false, mess: null,
    pricing: [
      { beds: 3, priceINR: { veg: 158200, nonVeg: 167700, special: 179600 } },
      { beds: 4, priceINR: { veg: 145300, nonVeg: 154800, special: 166700 } },
    ],
  },
  { code: "E",  fullName: "Sir C.V. Raman Block",             gender: "men", acType: "Non-AC",      bedTypes: [2],          bunker: "Non-Bunker", chotaDhobi: true,  mess: null,
    note: "No in-block mess — students assigned to nearby blocks.",
    pricing: [
      { beds: 2, priceINR: { veg: 131100, nonVeg: 140600, special: 152500 } },
    ],
  },
  { code: "F",  fullName: "Ramanujam Block",                  gender: "men", acType: "AC",          bedTypes: [2, 4, 6],    bunker: "Bunker",     chotaDhobi: true,  mess: "GRACE CATERERS (Veg & Special) + ANNAI ARAVINDHAR CATERERS (Non-Veg)",
    pricing: [
      { beds: 2, priceINR: { veg: 165000, nonVeg: 174500, special: 186400 } },
      { beds: 4, priceINR: { veg: 145300, nonVeg: 154800, special: 166700 } },
      { beds: 6, priceINR: { veg: 136800, nonVeg: 146300, special: 158200 } },
    ],
  },
  { code: "G",  fullName: "Socrates Block",                   gender: "men", acType: "AC & Non-AC", bedTypes: [1, 4],       bunker: "Bunker",     chotaDhobi: true,  mess: "RSM CATERERS (Veg & Special)",
    pricing: [
      { beds: 1, priceINR: { veg: 198900, nonVeg: 208400, special: 220300 } },
      { beds: 4, priceINR: { veg: 145300, nonVeg: 154800, special: 166700 } },
    ],
  },
  { code: "H",  fullName: "John F. Kennedy Block",            gender: "men", acType: "AC & Non-AC", bedTypes: [1, 3, 6],    bunker: "Non-Bunker", chotaDhobi: false, mess: null,
    pricing: [
      { beds: 1, priceINR: { veg: 198900, nonVeg: 208400, special: 220300 } },
      { beds: 3, priceINR: { veg: 158200, nonVeg: 167700, special: 179600 } },
      { beds: 6, priceINR: { veg: 136800, nonVeg: 146300, special: 158200 } },
    ],
  },
  { code: "J",  fullName: "John F. Kennedy Block (J Wing)",   gender: "men", acType: "AC",          bedTypes: [2, 3],       bunker: "Non-Bunker", chotaDhobi: false, mess: null },
  { code: "K",  fullName: "Dr. Sarvepalli Radhakrishnan Block", gender: "men", acType: "AC",        bedTypes: [4, 6],       bunker: "Bunker",     chotaDhobi: false, mess: "ZENITH MESS (Veg, Non-Veg & Special)",
    pricing: [
      { beds: 4, priceINR: { veg: 145300, nonVeg: 154800, special: 166700 } },
      { beds: 6, priceINR: { veg: 136800, nonVeg: 146300, special: 158200 } },
    ],
  },
  { code: "L",  fullName: "Netaji Subhas Chandra Bose Block", gender: "men", acType: "AC",          bedTypes: [2, 3, 4, 6], bunker: "Non-Bunker", chotaDhobi: true,  mess: "SHREE RAJA RAJESHWARI CATERING (Veg, Non-Veg & Special)",
    pricing: [
      { beds: 2, priceINR: { veg: 165000, nonVeg: 174500, special: 186400 } },
      { beds: 3, priceINR: { veg: 158200, nonVeg: 167700, special: 179600 } },
      { beds: 4, priceINR: { veg: 145300, nonVeg: 154800, special: 166700 } },
      { beds: 6, priceINR: { veg: 136800, nonVeg: 146300, special: 158200 } },
    ],
  },
  { code: "M",  fullName: "Quaid-E-Millat Muhammad Ismail Block", gender: "men", acType: "AC",     bedTypes: [2, 3, 6],    bunker: "Both",       chotaDhobi: true,  mess: "DARLING Mess (located in P Block)",
    pricing: [
      { beds: 2, priceINR: { veg: 165000, nonVeg: 174500, special: 186400 } },
      { beds: 3, priceINR: { veg: 158200, nonVeg: 167700, special: 179600 } },
      { beds: 6, priceINR: { veg: 136800, nonVeg: 146300, special: 158200 } },
    ],
  },
  { code: "R",  fullName: "Muthamizh Arignar Kalaignar M. Karunanidhi Block", gender: "men", acType: "AC", bedTypes: [2, 3, 4], bunker: "Non-Bunker", chotaDhobi: false, mess: "FUSION FOODS CATERING PVT. LTD. (Special Mess)",
    note: "Premium block — higher pricing than standard AC blocks.",
    pricing: [
      { beds: 2, priceINR: { veg: 223600, nonVeg: 233100, special: 245000 } },
      { beds: 3, priceINR: { veg: 210300, nonVeg: 219800, special: 231700 } },
      { beds: 4, priceINR: { veg: 199900, nonVeg: 209400, special: 221300 } },
    ],
  },
  { code: "T",  fullName: "Jagdish Chandra Bose Block",       gender: "men", acType: "AC",          bedTypes: [2, 3, 4],    bunker: "Non-Bunker", chotaDhobi: true,  mess: "GRACE-P CATERERS (Veg) + GRACE NON-VEG CATERERS (Non-Veg) + GRACE-SPECIAL CATERERS (Special)",
    pricing: [
      { beds: 2, priceINR: { veg: 165000, nonVeg: 174500, special: 186400 } },
      { beds: 3, priceINR: { veg: 158200, nonVeg: 167700, special: 179600 } },
      { beds: 4, priceINR: { veg: 145300, nonVeg: 154800, special: 166700 } },
    ],
  },
  { code: "S",  fullName: "S Block (Men's)",                  gender: "men", acType: "AC",          bedTypes: [2, 3, 4],    bunker: "Non-Bunker", chotaDhobi: true,  mess: null,
    pricing: [
      { beds: 2, priceINR: { veg: 165000, nonVeg: 174500, special: 186400 } },
      { beds: 3, priceINR: { veg: 158200, nonVeg: 167700, special: 179600 } },
      { beds: 4, priceINR: { veg: 145300, nonVeg: 154800, special: 166700 } },
    ],
  },
  // ── Ladies' — fees from official 2026-27 LH fee sheet ──
  { code: "A",  fullName: "A Block (Ladies)", gender: "ladies", acType: "AC", bedTypes: [2, 4, 6], bunker: "Non-Bunker", chotaDhobi: true, mess: null,
    pricing: [
      { beds: 2, priceINR: { veg: 177500, nonVeg: 187700, special: 200400 }, priceUSD: { veg: 2330, nonVeg: 2450, special: 2590 } },
      { beds: 4, priceINR: { veg: 156300, nonVeg: 166500, special: 179200 }, priceUSD: { veg: 2030, nonVeg: 2150, special: 2290 } },
      { beds: 6, priceINR: { veg: 147100, nonVeg: 157300, special: 170000 }, priceUSD: { veg: 1890, nonVeg: 2010, special: 2150 } },
    ],
  },
  { code: "B",  fullName: "B Block (Ladies)", gender: "ladies", acType: "AC", bedTypes: [2, 4, 6], bunker: "Non-Bunker", chotaDhobi: true, mess: null,
    pricing: [
      { beds: 2, priceINR: { veg: 177500, nonVeg: 187700, special: 200400 }, priceUSD: { veg: 2330, nonVeg: 2450, special: 2590 } },
      { beds: 4, priceINR: { veg: 156300, nonVeg: 166500, special: 179200 }, priceUSD: { veg: 2030, nonVeg: 2150, special: 2290 } },
      { beds: 6, priceINR: { veg: 147100, nonVeg: 157300, special: 170000 }, priceUSD: { veg: 1890, nonVeg: 2010, special: 2150 } },
    ],
  },
  { code: "C",  fullName: "C Block (Ladies)", gender: "ladies", acType: "AC", bedTypes: [2, 4, 6], bunker: "Non-Bunker", chotaDhobi: true, mess: null,
    pricing: [
      { beds: 2, priceINR: { veg: 177500, nonVeg: 187700, special: 200400 }, priceUSD: { veg: 2330, nonVeg: 2450, special: 2590 } },
      { beds: 4, priceINR: { veg: 156300, nonVeg: 166500, special: 179200 }, priceUSD: { veg: 2030, nonVeg: 2150, special: 2290 } },
      { beds: 6, priceINR: { veg: 147100, nonVeg: 157300, special: 170000 }, priceUSD: { veg: 1890, nonVeg: 2010, special: 2150 } },
    ],
  },
  { code: "D",  fullName: "D Block (Ladies)", gender: "ladies", acType: "AC", bedTypes: [2, 4, 6], bunker: "Non-Bunker", chotaDhobi: true, mess: null,
    pricing: [
      { beds: 2, priceINR: { veg: 177500, nonVeg: 187700, special: 200400 }, priceUSD: { veg: 2330, nonVeg: 2450, special: 2590 } },
      { beds: 4, priceINR: { veg: 156300, nonVeg: 166500, special: 179200 }, priceUSD: { veg: 2030, nonVeg: 2150, special: 2290 } },
      { beds: 6, priceINR: { veg: 147100, nonVeg: 157300, special: 170000 }, priceUSD: { veg: 1890, nonVeg: 2010, special: 2150 } },
    ],
  },
  { code: "E",  fullName: "E Block (Ladies)", gender: "ladies", acType: "AC", bedTypes: [2, 4, 6], bunker: "Non-Bunker", chotaDhobi: true, mess: null,
    pricing: [
      { beds: 2, priceINR: { veg: 177500, nonVeg: 187700, special: 200400 }, priceUSD: { veg: 2330, nonVeg: 2450, special: 2590 } },
      { beds: 4, priceINR: { veg: 156300, nonVeg: 166500, special: 179200 }, priceUSD: { veg: 2030, nonVeg: 2150, special: 2290 } },
      { beds: 6, priceINR: { veg: 147100, nonVeg: 157300, special: 170000 }, priceUSD: { veg: 1890, nonVeg: 2010, special: 2150 } },
    ],
  },
  { code: "F",  fullName: "F Block (Ladies)", gender: "ladies", acType: "AC", bedTypes: [2, 4, 6], bunker: "Non-Bunker", chotaDhobi: true, mess: null,
    pricing: [
      { beds: 2, priceINR: { veg: 177500, nonVeg: 187700, special: 200400 }, priceUSD: { veg: 2330, nonVeg: 2450, special: 2590 } },
      { beds: 4, priceINR: { veg: 156300, nonVeg: 166500, special: 179200 }, priceUSD: { veg: 2030, nonVeg: 2150, special: 2290 } },
      { beds: 6, priceINR: { veg: 147100, nonVeg: 157300, special: 170000 }, priceUSD: { veg: 1890, nonVeg: 2010, special: 2150 } },
    ],
  },
  { code: "H",  fullName: "H Block (Ladies)", gender: "ladies", acType: "AC", bedTypes: [2, 4, 6], bunker: "Non-Bunker", chotaDhobi: true, mess: null,
    pricing: [
      { beds: 2, priceINR: { veg: 177500, nonVeg: 187700, special: 200400 }, priceUSD: { veg: 2330, nonVeg: 2450, special: 2590 } },
      { beds: 4, priceINR: { veg: 156300, nonVeg: 166500, special: 179200 }, priceUSD: { veg: 2030, nonVeg: 2150, special: 2290 } },
      { beds: 6, priceINR: { veg: 147100, nonVeg: 157300, special: 170000 }, priceUSD: { veg: 1890, nonVeg: 2010, special: 2150 } },
    ],
  },
  { code: "J",  fullName: "J Block (Ladies)", gender: "ladies", acType: "AC", bedTypes: [2, 4, 6], bunker: "Non-Bunker", chotaDhobi: true, mess: null,
    pricing: [
      { beds: 2, priceINR: { veg: 177500, nonVeg: 187700, special: 200400 }, priceUSD: { veg: 2330, nonVeg: 2450, special: 2590 } },
      { beds: 4, priceINR: { veg: 156300, nonVeg: 166500, special: 179200 }, priceUSD: { veg: 2030, nonVeg: 2150, special: 2290 } },
      { beds: 6, priceINR: { veg: 147100, nonVeg: 157300, special: 170000 }, priceUSD: { veg: 1890, nonVeg: 2010, special: 2150 } },
    ],
  },
  { code: "S",  fullName: "Abdul Kalam Block (S Block Deluxe)", gender: "ladies", acType: "AC", bedTypes: [2, 3, 4, 6], bunker: "Non-Bunker", chotaDhobi: true, mess: null,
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
  if (type === "AC")
    return <span className="bg-blue-900/50 border border-transparent text-blue-300 text-[9px] font-bold px-1.5 py-0.5 rounded">AC</span>;
  if (type === "Non-AC")
    return <span className="bg-slate-700/50 border border-transparent text-slate-300 text-[9px] font-bold px-1.5 py-0.5 rounded">Non-AC</span>;
  return (
    <span className="flex gap-1">
      <span className="bg-blue-900/50 border border-transparent text-blue-300 text-[9px] font-bold px-1.5 py-0.5 rounded">AC</span>
      <span className="bg-slate-700/50 border border-transparent text-slate-300 text-[9px] font-bold px-1.5 py-0.5 rounded">Non-AC</span>
    </span>
  );
}

function STRCell({ value }: { value: number | null }) {
  if (value === null)
    return <td className="border border-transparent px-2 py-1.5 text-center text-slate-600 text-xs">—</td>;
  return <td className="border border-transparent px-2 py-1.5 text-center text-slate-200 text-xs font-medium">{value}</td>;
}

function BlockCard({ block }: { block: HostelBlock }) {
  const [showPricing, setShowPricing] = useState(false);
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const hasUSD = block.pricing?.some(p => p.priceUSD);

  return (
    <div className="bg-slate-900/80 border border-transparent rounded-xl p-4 flex flex-col gap-3 transition-colors">
      <div className="flex items-start gap-3">
        <div className="shrink-0 w-11 h-11 rounded-lg bg-slate-800 border border-transparent flex items-center justify-center">
          <span className="text-white font-bold text-sm">{block.code}</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-white font-semibold text-sm leading-tight">{block.fullName}</p>
          <p className="text-slate-500 text-[10px] mt-0.5">{block.code} Block</p>
        </div>
        <ACBadge type={block.acType} />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {block.bedTypes.map(b => (
          <span key={b} className="flex items-center gap-1 bg-slate-800/70 border border-transparent rounded px-2 py-0.5 text-[10px] text-slate-300">
            <Bed className="w-2.5 h-2.5 text-slate-400" />{b}-bed
          </span>
        ))}
        <span className="flex items-center gap-1 bg-slate-800/70 border border-transparent rounded px-2 py-0.5 text-[10px] text-slate-300">
          <Zap className="w-2.5 h-2.5 text-yellow-400" />{block.bunker}
        </span>
      </div>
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
      {block.mess && (
        <div className="flex items-start gap-1.5 text-[10px] text-orange-300/80 bg-orange-950/20 border border-transparent rounded-lg px-2.5 py-2">
          <Utensils className="w-3 h-3 shrink-0 mt-0.5 text-orange-400" />
          {block.mess}
        </div>
      )}
      {block.note && (
        <div className="flex items-start gap-1.5 text-[10px] text-slate-400 bg-slate-800/40 border border-transparent rounded-lg px-2.5 py-2">
          <Info className="w-3 h-3 shrink-0 mt-0.5 text-slate-500" />
          {block.note}
        </div>
      )}
      {block.pricing && block.pricing.length > 0 && (
        <div>
          <button
            onClick={() => setShowPricing(p => !p)}
            className="w-full flex items-center justify-between text-[10px] text-slate-400 hover:text-slate-200 bg-slate-800/40 border border-transparent rounded-lg px-2.5 py-1.5 transition-colors"
          >
            <span className="flex items-center gap-1.5"><IndianRupee className="w-3 h-3" />Fees 2026-27</span>
            <span className="text-slate-600">{showPricing ? "▲ hide" : "▼ show"}</span>
          </button>
          {showPricing && (
            <div className="mt-1.5 rounded-lg overflow-hidden border border-transparent text-[10px]">
              {hasUSD && (
                <div className="flex items-center gap-1 bg-slate-800/50 px-2.5 py-1 border-b border-transparent">
                  <button
                    onClick={() => setCurrency("INR")}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-semibold transition-colors ${currency === "INR" ? "bg-blue-700 text-white" : "text-slate-500 hover:text-slate-300"}`}
                  >
                    <IndianRupee className="w-2.5 h-2.5" />INR
                  </button>
                  <button
                    onClick={() => setCurrency("USD")}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-semibold transition-colors ${currency === "USD" ? "bg-green-700 text-white" : "text-slate-500 hover:text-slate-300"}`}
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
                    <tr key={i} className="border-t border-transparent hover:bg-slate-800/30">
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

export default function CounsellingInfoPage() {
  const [tab, setTab] = useState<"men" | "ladies">("men");
  const [search, setSearch] = useState("");

  const filteredBlocks = BLOCKS.filter(b => {
    if (b.gender !== tab) return false;
    const q = search.toLowerCase();
    return (
      b.code.toLowerCase().includes(q) ||
      b.fullName.toLowerCase().includes(q) ||
      (b.mess ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6">

      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <Building2 className="w-7 h-7 text-teal-400" />
          <h1 className="text-2xl sm:text-3xl font-bold text-white">2026 Hostel Counselling</h1>
        </div>
        <p className="text-slate-400 text-sm">
          Schedules, seat availability, block details and fees for VIT Vellore 2026-27.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-900 border border-transparent rounded-xl p-1 w-fit mb-6">
        <button
          onClick={() => { setTab("men"); setSearch(""); }}
          className={`flex items-center gap-1.5 px-5 py-2 rounded-lg text-sm font-semibold transition-colors ${tab === "men" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}
        >
          <Users className="w-4 h-4" />Men&apos;s Hostel
        </button>
        <button
          onClick={() => { setTab("ladies"); setSearch(""); }}
          className={`flex items-center gap-1.5 px-5 py-2 rounded-lg text-sm font-semibold transition-colors ${tab === "ladies" ? "bg-pink-600 text-white" : "text-slate-400 hover:text-white"}`}
        >
          <Users className="w-4 h-4" />Ladies&apos; Hostel
        </button>
      </div>

      {/* ─── MEN'S TAB ─────────────────────────────────────────────── */}
      {tab === "men" && (
        <div className="space-y-6">

          {/* Schedule */}
          <div className="card border-transparent bg-blue-950/10">
            <h3 className="text-xs font-bold text-blue-300 mb-2">Counselling Schedule — Anna Auditorium &amp; CS Hall</h3>
            <div className="space-y-1">
              <div className="flex gap-2 text-xs"><span className="text-orange-400 font-bold shrink-0 w-24">Mar 6, 2026</span><span className="text-slate-300">NRI &amp; Foreign category students</span></div>
              <div className="flex gap-2 text-xs"><span className="text-emerald-400 font-bold shrink-0 w-24">Mar 7–8, 2026</span><span className="text-slate-300">Indian category — GP1, GP2, GP3 students</span></div>
            </div>
            <p className="text-xs text-slate-500 mt-2">Senior blocks: <span className="font-mono text-slate-400">A B BX C D DX E F G H J K L M T R</span></p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="card text-center py-2"><p className="text-xl font-bold text-blue-400">19</p><p className="text-[10px] text-slate-400 mt-0.5">Blocks</p></div>
            <div className="card text-center py-2"><p className="text-xl font-bold text-emerald-400">22,011</p><p className="text-[10px] text-slate-400 mt-0.5">Total Seats</p></div>
            <div className="card text-center py-2"><p className="text-sm font-bold text-fuchsia-400">AC &amp; NAC</p><p className="text-[10px] text-slate-400 mt-0.5">Room Types</p></div>
            <div className="card text-center py-2"><p className="text-xl font-bold text-yellow-400">1–8</p><p className="text-[10px] text-slate-400 mt-0.5">Bed Options</p></div>
          </div>

          {/* STR Table */}
          <div>
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
              <span className="w-3 h-px bg-slate-600" />Seat Availability (STR)<span className="flex-1 h-px bg-slate-800" />
            </h3>
            <div className="overflow-x-auto rounded-xl border border-transparent">
              <table className="w-full border-collapse text-sm min-w-[720px]">
                <thead>
                  <tr className="bg-slate-800">
                    <th rowSpan={2} className="border border-transparent px-2 py-2 text-center text-slate-300 font-semibold text-xs">#</th>
                    <th rowSpan={2} className="border border-transparent px-2 py-2 text-center text-slate-300 font-semibold text-xs">Block</th>
                    <th rowSpan={2} className="border border-transparent px-2 py-2 text-left   text-slate-300 font-semibold text-xs">Building</th>
                    <th colSpan={2} className="border border-transparent px-1 py-1.5 text-center text-blue-300    font-semibold text-xs bg-blue-950/40">1B</th>
                    <th colSpan={2} className="border border-transparent px-1 py-1.5 text-center text-teal-300    font-semibold text-xs bg-teal-950/40">2B</th>
                    <th colSpan={2} className="border border-transparent px-1 py-1.5 text-center text-fuchsia-300 font-semibold text-xs bg-fuchsia-950/40">3B</th>
                    <th colSpan={2} className="border border-transparent px-1 py-1.5 text-center text-orange-300  font-semibold text-xs bg-orange-950/40">4B</th>
                    <th colSpan={2} className="border border-transparent px-1 py-1.5 text-center text-yellow-300  font-semibold text-xs bg-yellow-950/40">6B</th>
                    <th colSpan={2} className="border border-transparent px-1 py-1.5 text-center text-pink-300    font-semibold text-xs bg-pink-950/40">8B</th>
                    <th rowSpan={2} className="border border-transparent px-2 py-2 text-center text-emerald-300 font-semibold text-xs">Total</th>
                  </tr>
                  <tr className="bg-slate-800/70">
                    <th className="border border-transparent px-1 py-1 text-center text-blue-400    font-medium text-[10px] bg-blue-950/20">AC</th>
                    <th className="border border-transparent px-1 py-1 text-center text-blue-400    font-medium text-[10px] bg-blue-950/20">NAC</th>
                    <th className="border border-transparent px-1 py-1 text-center text-teal-400    font-medium text-[10px] bg-teal-950/20">AC</th>
                    <th className="border border-transparent px-1 py-1 text-center text-teal-400    font-medium text-[10px] bg-teal-950/20">NAC</th>
                    <th className="border border-transparent px-1 py-1 text-center text-fuchsia-400 font-medium text-[10px] bg-fuchsia-950/20">AC</th>
                    <th className="border border-transparent px-1 py-1 text-center text-fuchsia-400 font-medium text-[10px] bg-fuchsia-950/20">NAC</th>
                    <th className="border border-transparent px-1 py-1 text-center text-orange-400  font-medium text-[10px] bg-orange-950/20">AC</th>
                    <th className="border border-transparent px-1 py-1 text-center text-orange-400  font-medium text-[10px] bg-orange-950/20">NAC</th>
                    <th className="border border-transparent px-1 py-1 text-center text-yellow-400  font-medium text-[10px] bg-yellow-950/20">AC</th>
                    <th className="border border-transparent px-1 py-1 text-center text-yellow-400  font-medium text-[10px] bg-yellow-950/20">NAC</th>
                    <th className="border border-transparent px-1 py-1 text-center text-pink-400    font-medium text-[10px] bg-pink-950/20">AC</th>
                    <th className="border border-transparent px-1 py-1 text-center text-pink-400    font-medium text-[10px] bg-pink-950/20">NAC</th>
                  </tr>
                </thead>
                <tbody>
                  {MH_STR.map((b, i) => (
                    <tr key={b.sno} className={i % 2 === 0 ? "bg-slate-900/60 hover:bg-slate-800/60" : "bg-slate-900/20 hover:bg-slate-800/40"}>
                      <td className="border border-transparent px-1.5 py-1.5 text-center text-slate-500 text-xs">{b.sno}</td>
                      <td className="border border-transparent px-1.5 py-1.5 text-center font-bold text-blue-400 text-xs">{b.block}</td>
                      <td className="border border-transparent px-2   py-1.5 text-left   text-slate-200 text-xs font-medium whitespace-nowrap">{b.name}</td>
                      <STRCell value={b.beds1ac}/><STRCell value={b.beds1nac}/>
                      <STRCell value={b.beds2ac}/><STRCell value={b.beds2nac}/>
                      <STRCell value={b.beds3ac}/><STRCell value={b.beds3nac}/>
                      <STRCell value={b.beds4ac}/><STRCell value={b.beds4nac}/>
                      <STRCell value={b.beds6ac}/><STRCell value={b.beds6nac}/>
                      <STRCell value={b.beds8ac}/><STRCell value={b.beds8nac}/>
                      <td className="border border-transparent px-1.5 py-1.5 text-center font-bold text-emerald-400 text-xs">{b.total.toLocaleString()}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-700/50">
                    <td colSpan={3} className="border border-transparent px-2 py-2 text-right text-slate-300 text-xs font-bold">Total</td>
                    <td className="border border-transparent px-1 py-2 text-center text-blue-300    text-xs">533</td>
                    <td className="border border-transparent px-1 py-2 text-center text-blue-300    text-xs">481</td>
                    <td className="border border-transparent px-1 py-2 text-center text-teal-300    text-xs">3270</td>
                    <td className="border border-transparent px-1 py-2 text-center text-teal-300    text-xs">742</td>
                    <td className="border border-transparent px-1 py-2 text-center text-fuchsia-300 text-xs">2832</td>
                    <td className="border border-transparent px-1 py-2 text-center text-fuchsia-300 text-xs">1131</td>
                    <td className="border border-transparent px-1 py-2 text-center text-orange-300  text-xs">5388</td>
                    <td className="border border-transparent px-1 py-2 text-center text-orange-300  text-xs">1628</td>
                    <td className="border border-transparent px-1 py-2 text-center text-yellow-300  text-xs">4620</td>
                    <td className="border border-transparent px-1 py-2 text-center text-yellow-300  text-xs">1122</td>
                    <td className="border border-transparent px-1 py-2 text-center text-pink-300    text-xs">264</td>
                    <td className="border border-transparent px-1 py-2 text-center text-pink-300    text-xs">0</td>
                    <td className="border border-transparent px-1 py-2 text-center text-emerald-300 text-xs font-bold">22,011</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Block detail cards */}
          <div>
            <div className="flex flex-col sm:flex-row gap-3 mb-4 items-start sm:items-center">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest flex items-center gap-2 flex-1">
                <span className="w-3 h-px bg-slate-600" />Block Details &amp; Fees<span className="flex-1 h-px bg-slate-800" />
              </h3>
              <input
                type="text"
                placeholder="Search block…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="bg-slate-900 border border-transparent rounded-xl px-4 py-1.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-slate-500 w-full sm:w-52"
              />
            </div>
            <div className="flex flex-wrap gap-3 mb-3 text-[10px] text-slate-500">
              <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-emerald-400" />Available</span>
              <span className="flex items-center gap-1"><XCircle className="w-3 h-3 text-slate-500" />Not available</span>
              <span className="flex items-center gap-1"><Shirt className="w-3 h-3 text-slate-400" />Chota Dhobi = in-block laundry</span>
            </div>
            {filteredBlocks.length === 0 ? (
              <p className="text-slate-500 text-sm text-center py-10">No blocks match your search.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredBlocks.map(b => <BlockCard key={b.code + b.gender} block={b} />)}
              </div>
            )}
          </div>

        </div>
      )}

      {/* ─── LADIES' TAB ───────────────────────────────────────────── */}
      {tab === "ladies" && (
        <div className="space-y-6">

          {/* Schedule */}
          <div className="card border-transparent bg-pink-950/10">
            <h3 className="text-xs font-bold text-pink-300 mb-3">Counselling Schedule — Anna Auditorium &amp; CS Hall</h3>
            <p className="text-xs font-semibold text-orange-300 mb-1.5">March 5, 2026 (Thursday)</p>
            <div className="space-y-1 pl-3 border-l border-transparent mb-3">
              <div className="flex justify-between text-xs"><span className="text-slate-300">NRI 1 — Rank 1 to 87</span><span className="text-slate-400">7:00 PM onward</span></div>
              <div className="flex justify-between text-xs"><span className="text-slate-300">NRI 2 — Rank 1 to 111</span><span className="text-slate-400">7:20 PM onward</span></div>
              <div className="flex justify-between text-xs"><span className="text-slate-300">NRI 3 — Rank 1 to 110</span><span className="text-slate-400">7:40 PM onward</span></div>
              <div className="flex justify-between text-xs"><span className="text-slate-300">GP4 — Rank 1 to 687</span><span className="text-slate-400">8:00 PM onward</span></div>
            </div>
            <p className="text-xs font-semibold text-emerald-300 mb-1.5">March 6, 2026 (Friday)</p>
            <div className="space-y-1 pl-3 border-l border-transparent">
              <div className="flex justify-between text-xs"><span className="text-slate-300">GP1 — Rank 1 to 1415</span><span className="text-slate-400">8:00 AM onward</span></div>
              <div className="flex justify-between text-xs"><span className="text-slate-300">GP2 — Rank 1 to 2061</span><span className="text-slate-400">11:00 AM onward</span></div>
              <div className="flex justify-between text-xs"><span className="text-slate-300">GP3 — Rank 1 to 1729</span><span className="text-slate-400">2:00 PM onward</span></div>
            </div>
            <p className="text-xs text-slate-500 mt-3">Senior blocks: <span className="font-mono text-slate-400">A B C D E F H J S</span></p>
          </div>

          {/* Fee terms */}
          <div className="card border-transparent bg-teal-950/10">
            <h3 className="text-xs font-bold text-teal-300 mb-2">Fee Terms — 2026-27 (Official LH Sheet)</h3>
            <div className="grid sm:grid-cols-3 gap-3 text-xs">
              <div className="flex items-start gap-2 text-slate-300"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" /><span>Fee covers <strong className="text-white">both semesters</strong> (Fall &amp; Winter)</span></div>
              <div className="flex items-start gap-2 text-slate-300"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" /><span>Annual laundry included — <strong className="text-white">44 washes</strong></span></div>
              <div className="flex items-start gap-2 text-slate-300"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" /><span>Mess change allowed <strong className="text-white">once per month</strong></span></div>
              <div className="flex items-start gap-2 text-slate-300 sm:col-span-3"><AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" /><span className="text-amber-200">No fee refund for downgrading mess option after selection.</span></div>
            </div>
          </div>

          {/* Block detail cards */}
          <div>
            <div className="flex flex-col sm:flex-row gap-3 mb-4 items-start sm:items-center">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest flex items-center gap-2 flex-1">
                <span className="w-3 h-px bg-slate-600" />Block Details &amp; Fees<span className="flex-1 h-px bg-slate-800" />
              </h3>
              <input
                type="text"
                placeholder="Search block…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="bg-slate-900 border border-transparent rounded-xl px-4 py-1.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-slate-500 w-full sm:w-52"
              />
            </div>
            <div className="flex flex-wrap gap-3 mb-3 text-[10px] text-slate-500">
              <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-emerald-400" />Available</span>
              <span className="flex items-center gap-1"><XCircle className="w-3 h-3 text-slate-500" />Not available</span>
              <span className="flex items-center gap-1"><Shirt className="w-3 h-3 text-slate-400" />Chota Dhobi = in-block laundry</span>
            </div>
            {filteredBlocks.length === 0 ? (
              <p className="text-slate-500 text-sm text-center py-10">No blocks match your search.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredBlocks.map(b => <BlockCard key={b.code + b.gender} block={b} />)}
              </div>
            )}
          </div>

        </div>
      )}

      <p className="text-xs text-slate-600 mt-8">
        Figures may change — always verify with official counselling materials. LH fees are from the official 2026-27 fee sheet. MH fees reflect the previous academic year.
      </p>
    </div>
  );
}
