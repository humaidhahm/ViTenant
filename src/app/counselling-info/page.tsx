import type { Metadata } from "next";
import { Clock } from "lucide-react";

export const metadata: Metadata = {
  title: "2026 Counselling Info — ViTenant",
  description: "Blockwise STR details for VIT Vellore Men's Hostel — helpful for 2026-27 hostel counselling seat allocation.",
};

const blocks = [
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

function Cell({ value }: { value: number | null }) {
  if (value === null) return <td className="border border-slate-700 px-2 py-1.5 text-center text-slate-600 text-xs">—</td>;
  return <td className="border border-slate-700 px-2 py-1.5 text-center text-slate-200 text-xs font-medium">{value}</td>;
}

function GeneralInfo() {
  return (
    <div className="space-y-4">
      {/* Key dates - common to both */}
      <div className="card border-blue-900/50 bg-blue-950/10">
        <h4 className="text-sm font-bold text-blue-300 mb-3">Common Key Dates</h4>
        <ul className="space-y-2 text-sm text-slate-300">
          <li className="flex gap-2"><span className="text-blue-400 font-bold shrink-0">May 4, 2026</span> — View allotted room type &amp; fee payment opens on VTOP at 2:30 PM</li>
          <li className="flex gap-2"><span className="text-pink-400 font-bold shrink-0">May 9, 2026</span> — Deadline to select preferred mess</li>
          <li className="flex gap-2"><span className="text-yellow-400 font-bold shrink-0">Jul 3, 2026</span> — Deadline to complete fee payment &amp; generate receipt</li>
          <li className="flex gap-2"><span className="text-slate-400 font-bold shrink-0">Counselling day</span> — Students attending get OD for their scheduled slot &amp; the subsequent slot</li>
        </ul>
        <p className="text-xs text-slate-500 mt-2">Counselling dates differ per hostel — see each section below.</p>
      </div>

      {/* Categories */}
      <div className="card border-slate-700">
        <h4 className="text-sm font-bold text-slate-200 mb-2">Category Groups</h4>
        <p className="text-xs text-slate-400">
          <span className="text-orange-300 font-semibold">NRI 1, 2 &amp; 3</span> — for NRI &amp; foreign category students &nbsp;|&nbsp;
          <span className="text-emerald-300 font-semibold">GP 1, 2, 3 &amp; 4</span> — for Indian category students
        </p>
      </div>

      {/* NCGPA */}
      <div className="card border-fuchsia-900/50 bg-fuchsia-950/10">
        <h4 className="text-sm font-bold text-fuchsia-300 mb-2">NCGPA Based Ranking</h4>
        <p className="text-xs text-slate-400 mb-2">Room reservations are solely based on Normalised CGPA Ranking.</p>
        <div className="bg-slate-800 rounded-lg px-4 py-2.5 text-center">
          <span className="text-sm font-mono font-bold text-white">NCGPA = CGPA × (GROUP TOPPER CGPA / BRANCH TOPPER CGPA)</span>
        </div>
      </div>

      {/* Hostel allotment groups */}
      <div className="card border-slate-700">
        <h4 className="text-sm font-bold text-slate-200 mb-3">Hostel Room Allotment Policy (2026–27)</h4>
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            {
              group: "Group I (G1)", color: "text-blue-400 border-blue-800 bg-blue-950/20",
              items: [
                "III Year — B.Des, B.Tech, M.Tech (Int.) & M.Sc. (Int.)",
                "II Year — BBA, BCA, B.Com & B.Sc.",
                "III Year — B.Arch",
              ],
            },
            {
              group: "Group II (G2)", color: "text-teal-400 border-teal-800 bg-teal-950/20",
              items: [
                "II Year — B.Tech, B.Arch, B.Sc (Agri), B.Des, M.Tech (Int.) & M.Sc. (Int.)",
              ],
            },
            {
              group: "Group III (G3)", color: "text-fuchsia-400 border-fuchsia-800 bg-fuchsia-950/20",
              items: [
                "I Year — BBA, BCA, B.Com, B.Sc, B.Arch, B.Des, B.Tech & B.Sc (Agri)",
                "I Year — M.Tech (Int.) & M.Sc. (Int.)",
              ],
            },
            {
              group: "Group IV (G4)", color: "text-orange-400 border-orange-800 bg-orange-950/20",
              items: [
                "I Year — M.Arch, MBA, M.Des, MSc, MSW",
                "IV Year — M.Tech (Int.) & M.Sc. (Int.)",
              ],
            },
          ].map((g) => (
            <div key={g.group} className={`rounded-lg border p-3 ${g.color}`}>
              <p className="font-bold text-xs mb-1.5">{g.group}</p>
              <ul className="space-y-1">
                {g.items.map((item, i) => (
                  <li key={i} className="text-xs text-slate-300 flex gap-1.5"><span className="text-slate-500 shrink-0">{i + 1}.</span>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Counselling Process */}
      <div className="card border-slate-700">
        <h4 className="text-sm font-bold text-slate-200 mb-2">Counselling Process Guidelines</h4>
        <ul className="space-y-1.5 text-xs text-slate-400">
          <li className="flex gap-2"><span className="text-emerald-500 shrink-0">•</span>NCGPA rank and slot timings will be available in the student&apos;s login portal one day prior to the counselling date</li>
          <li className="flex gap-2"><span className="text-emerald-500 shrink-0">•</span>Room vacancy details will be displayed on screen at Anna Auditorium during the counselling session</li>
          <li className="flex gap-2"><span className="text-emerald-500 shrink-0">•</span>Students will be called as per their NCGPA rank within their group</li>
          <li className="flex gap-2"><span className="text-emerald-500 shrink-0">•</span>Room allotment carried out only if the group meets the full room strength (e.g. 4 students for a 4-bedded room)</li>
          <li className="flex gap-2"><span className="text-emerald-500 shrink-0">•</span>Students can choose roommates within their own group. G2 may choose G1; G3 may choose G1 &amp; G2. G1 &amp; G4 must stay within their own group. Indians can choose NRI &amp; Foreign students as roommates</li>
          <li className="flex gap-2"><span className="text-emerald-500 shrink-0">•</span>Higher-ranked students can group lower-NCGPA students for shared accommodation (2–6 bedded rooms)</li>
          <li className="flex gap-2"><span className="text-emerald-500 shrink-0">•</span>Room check-in will only be permitted after fee payment is successfully completed</li>
        </ul>
      </div>

      {/* Hall Guidelines */}
      <div className="card border-amber-900/50 bg-amber-950/10">
        <h4 className="text-sm font-bold text-amber-300 mb-2">Counselling Hall Guidelines</h4>
        <ul className="space-y-1.5 text-xs text-slate-400">
          <li className="flex gap-2"><span className="text-amber-500 shrink-0">•</span>Only the top-ranked student in each group is permitted to enter the counselling hall (CS Hall)</li>
          <li className="flex gap-2"><span className="text-amber-500 shrink-0">•</span>The top-ranked student must bring their own ID card and ID cards of all chosen roommates</li>
          <li className="flex gap-2"><span className="text-amber-500 shrink-0">•</span>Once a room type/block is selected, the decision is <span className="text-white font-semibold">final and irrevocable</span></li>
          <li className="flex gap-2"><span className="text-amber-500 shrink-0">•</span>The group leader must come prepared to split the group if the required room type is unavailable</li>
          <li className="flex gap-2"><span className="text-amber-500 shrink-0">•</span>Students unable to attend may authorise a friend with prior ACW/Chief Warden approval at least one week in advance</li>
          <li className="flex gap-2"><span className="text-amber-500 shrink-0">•</span>Students with bunk beds are eligible for the lower bunk for either Fall or Winter semester</li>
        </ul>
      </div>

      {/* Refund Policy */}
      <div className="card border-slate-700">
        <h4 className="text-sm font-bold text-slate-200 mb-2">Refund Policy</h4>
        <ul className="space-y-1.5 text-xs text-slate-400">
          <li className="flex gap-2"><span className="text-blue-500 shrink-0">•</span>Final year students vacating for projects or internships outside VIT are eligible for a fee refund</li>
          <li className="flex gap-2"><span className="text-blue-500 shrink-0">•</span>Refund processed on a monthly pro-rata basis per the institute&apos;s refund policy</li>
          <li className="flex gap-2"><span className="text-blue-500 shrink-0">•</span>Submit your internship offer letter to initiate the refund process</li>
        </ul>
      </div>

      {/* Important Notes */}
      <div className="card border-red-900/50 bg-red-950/10">
        <h4 className="text-sm font-bold text-red-300 mb-2">Important Notes</h4>
        <ul className="space-y-1.5 text-xs text-slate-400">
          <li className="flex gap-2"><span className="text-red-500 shrink-0">•</span>No hosteller should skip the counselling process unless prior permission is obtained</li>
          <li className="flex gap-2"><span className="text-red-500 shrink-0">•</span>Updated fees structure will be shared once finalised</li>
          <li className="flex gap-2"><span className="text-red-500 shrink-0">•</span>Ensure your mobile number is verified with your proctor in advance to receive counselling updates</li>
          <li className="flex gap-2"><span className="text-red-400 font-semibold shrink-0">⚠</span><span className="text-red-300 font-semibold">Room changes will not be permitted under any circumstances after the counselling process</span></li>
        </ul>
      </div>
    </div>
  );
}

export default function CounsellingInfoPage() {
  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-white">2026 Counselling Info</h1>
        <p className="text-slate-400 mt-1 text-sm">
          VIT Vellore hostel allotment info for the 2026–27 academic year. Crowdsourced from students.
        </p>
      </div>

      {/* ── Common General Info ── */}
      <section className="mb-8">
        <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
          <span className="w-4 h-px bg-slate-600" />General Info — Applies to Both Hostels<span className="flex-1 h-px bg-slate-800" />
        </h2>
        <GeneralInfo />
      </section>

      {/* ── Divider ── */}
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1 h-px bg-slate-700" />
        <span className="text-xs text-slate-500 uppercase tracking-widest">Rooms Available</span>
        <div className="flex-1 h-px bg-slate-700" />
      </div>

      {/* ── Side-by-side hostel columns ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Men's Hostel */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1 h-6 rounded-full bg-blue-500" />
            <h2 className="text-lg font-bold text-white">Men&apos;s Hostel</h2>
            <span className="text-xs text-slate-500 ml-auto">22,011 seats · 19 blocks</span>
          </div>
          <div className="card border-blue-900/50 bg-blue-950/10 mb-4">
            <h4 className="text-xs font-bold text-blue-300 mb-2">Counselling Schedule — Anna Auditorium &amp; CS Hall</h4>
            <div className="space-y-1">
              <div className="flex gap-2 text-xs"><span className="text-orange-400 font-bold shrink-0 w-24">Mar 6, 2026</span><span className="text-slate-300">NRI &amp; Foreign category students</span></div>
              <div className="flex gap-2 text-xs"><span className="text-emerald-400 font-bold shrink-0 w-24">Mar 7–8, 2026</span><span className="text-slate-300">Indian category (GP1, GP2, GP3) students</span></div>
            </div>
            <p className="text-xs text-slate-500 mt-2">Senior blocks: <span className="font-mono text-slate-400">MHA MHB MHBX MHC MHD MHDX MHE MHF MHG MHH MHJ MHK MHL MHM MHT MHR</span></p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
            <div className="card text-center py-2">
              <p className="text-xl font-bold text-blue-400">19</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Blocks</p>
            </div>
            <div className="card text-center py-2">
              <p className="text-xl font-bold text-emerald-400">22,011</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Total Seats</p>
            </div>
            <div className="card text-center py-2">
              <p className="text-sm font-bold text-fuchsia-400">AC &amp; NAC</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Room Types</p>
            </div>
            <div className="card text-center py-2">
              <p className="text-xl font-bold text-yellow-400">1–8</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Bed Options</p>
            </div>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-700">
            <table className="w-full border-collapse text-sm min-w-[700px]">
              <thead>
                <tr className="bg-slate-800">
                  <th rowSpan={2} className="border border-slate-700 px-2 py-2 text-center text-slate-300 font-semibold text-xs">#</th>
                  <th rowSpan={2} className="border border-slate-700 px-2 py-2 text-center text-slate-300 font-semibold text-xs">Block</th>
                  <th rowSpan={2} className="border border-slate-700 px-2 py-2 text-left text-slate-300 font-semibold text-xs">Building</th>
                  <th colSpan={2} className="border border-slate-700 px-1 py-1.5 text-center text-blue-300 font-semibold text-xs bg-blue-950/40">1B</th>
                  <th colSpan={2} className="border border-slate-700 px-1 py-1.5 text-center text-teal-300 font-semibold text-xs bg-teal-950/40">2B</th>
                  <th colSpan={2} className="border border-slate-700 px-1 py-1.5 text-center text-fuchsia-300 font-semibold text-xs bg-fuchsia-950/40">3B</th>
                  <th colSpan={2} className="border border-slate-700 px-1 py-1.5 text-center text-orange-300 font-semibold text-xs bg-orange-950/40">4B</th>
                  <th colSpan={2} className="border border-slate-700 px-1 py-1.5 text-center text-yellow-300 font-semibold text-xs bg-yellow-950/40">6B</th>
                  <th colSpan={2} className="border border-slate-700 px-1 py-1.5 text-center text-pink-300 font-semibold text-xs bg-pink-950/40">8B</th>
                  <th rowSpan={2} className="border border-slate-700 px-2 py-2 text-center text-emerald-300 font-semibold text-xs">Total</th>
                </tr>
                <tr className="bg-slate-800/70">
                  <th className="border border-slate-700 px-1 py-1 text-center text-blue-400 font-medium text-[10px] bg-blue-950/20">AC</th>
                  <th className="border border-slate-700 px-1 py-1 text-center text-blue-400 font-medium text-[10px] bg-blue-950/20">NAC</th>
                  <th className="border border-slate-700 px-1 py-1 text-center text-teal-400 font-medium text-[10px] bg-teal-950/20">AC</th>
                  <th className="border border-slate-700 px-1 py-1 text-center text-teal-400 font-medium text-[10px] bg-teal-950/20">NAC</th>
                  <th className="border border-slate-700 px-1 py-1 text-center text-fuchsia-400 font-medium text-[10px] bg-fuchsia-950/20">AC</th>
                  <th className="border border-slate-700 px-1 py-1 text-center text-fuchsia-400 font-medium text-[10px] bg-fuchsia-950/20">NAC</th>
                  <th className="border border-slate-700 px-1 py-1 text-center text-orange-400 font-medium text-[10px] bg-orange-950/20">AC</th>
                  <th className="border border-slate-700 px-1 py-1 text-center text-orange-400 font-medium text-[10px] bg-orange-950/20">NAC</th>
                  <th className="border border-slate-700 px-1 py-1 text-center text-yellow-400 font-medium text-[10px] bg-yellow-950/20">AC</th>
                  <th className="border border-slate-700 px-1 py-1 text-center text-yellow-400 font-medium text-[10px] bg-yellow-950/20">NAC</th>
                  <th className="border border-slate-700 px-1 py-1 text-center text-pink-400 font-medium text-[10px] bg-pink-950/20">AC</th>
                  <th className="border border-slate-700 px-1 py-1 text-center text-pink-400 font-medium text-[10px] bg-pink-950/20">NAC</th>
                </tr>
              </thead>
              <tbody>
                {blocks.map((b, i) => (
                  <tr key={b.sno} className={i % 2 === 0 ? "bg-slate-900/60 hover:bg-slate-800/60 transition-colors" : "bg-slate-900/20 hover:bg-slate-800/40 transition-colors"}>
                    <td className="border border-slate-700 px-1.5 py-1.5 text-center text-slate-500 text-xs">{b.sno}</td>
                    <td className="border border-slate-700 px-1.5 py-1.5 text-center font-bold text-blue-400 text-xs">{b.block}</td>
                    <td className="border border-slate-700 px-2 py-1.5 text-left text-slate-200 text-xs font-medium whitespace-nowrap">{b.name}</td>
                    <Cell value={b.beds1ac} /><Cell value={b.beds1nac} />
                    <Cell value={b.beds2ac} /><Cell value={b.beds2nac} />
                    <Cell value={b.beds3ac} /><Cell value={b.beds3nac} />
                    <Cell value={b.beds4ac} /><Cell value={b.beds4nac} />
                    <Cell value={b.beds6ac} /><Cell value={b.beds6nac} />
                    <Cell value={b.beds8ac} /><Cell value={b.beds8nac} />
                    <td className="border border-slate-700 px-1.5 py-1.5 text-center font-bold text-emerald-400 text-xs">{b.total.toLocaleString()}</td>
                  </tr>
                ))}
                <tr className="bg-slate-700/50">
                  <td colSpan={3} className="border border-slate-600 px-2 py-2 text-right text-slate-300 text-xs font-bold">Total</td>
                  <td className="border border-slate-600 px-1 py-2 text-center text-blue-300 text-xs">533</td>
                  <td className="border border-slate-600 px-1 py-2 text-center text-blue-300 text-xs">481</td>
                  <td className="border border-slate-600 px-1 py-2 text-center text-teal-300 text-xs">3270</td>
                  <td className="border border-slate-600 px-1 py-2 text-center text-teal-300 text-xs">742</td>
                  <td className="border border-slate-600 px-1 py-2 text-center text-fuchsia-300 text-xs">2832</td>
                  <td className="border border-slate-600 px-1 py-2 text-center text-fuchsia-300 text-xs">1131</td>
                  <td className="border border-slate-600 px-1 py-2 text-center text-orange-300 text-xs">5388</td>
                  <td className="border border-slate-600 px-1 py-2 text-center text-orange-300 text-xs">1628</td>
                  <td className="border border-slate-600 px-1 py-2 text-center text-yellow-300 text-xs">4620</td>
                  <td className="border border-slate-600 px-1 py-2 text-center text-yellow-300 text-xs">1122</td>
                  <td className="border border-slate-600 px-1 py-2 text-center text-pink-300 text-xs">264</td>
                  <td className="border border-slate-600 px-1 py-2 text-center text-pink-300 text-xs">0</td>
                  <td className="border border-slate-600 px-1 py-2 text-center text-emerald-300 text-xs font-bold">22,011</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Ladies' Hostel */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1 h-6 rounded-full bg-pink-500" />
            <h2 className="text-lg font-bold text-white">Ladies&apos; Hostel</h2>
          </div>
          {/* Counselling Schedule */}
          <div className="card border-pink-900/50 bg-pink-950/10 mb-4">
            <h4 className="text-xs font-bold text-pink-300 mb-3">Counselling Schedule — Anna Auditorium &amp; CS Hall</h4>
            <p className="text-xs font-semibold text-orange-300 mb-1.5">March 5, 2026 (Thursday)</p>
            <div className="space-y-1 pl-2 border-l border-orange-800 mb-3">
              <div className="flex justify-between text-xs"><span className="text-slate-300">NRI 1 — Rank 1 to 87</span><span className="text-slate-400">7:00 PM onward</span></div>
              <div className="flex justify-between text-xs"><span className="text-slate-300">NRI 2 — Rank 1 to 111</span><span className="text-slate-400">7:20 PM onward</span></div>
              <div className="flex justify-between text-xs"><span className="text-slate-300">NRI 3 — Rank 1 to 110</span><span className="text-slate-400">7:40 PM onward</span></div>
              <div className="flex justify-between text-xs"><span className="text-slate-300">GP4 — Rank 1 to 687</span><span className="text-slate-400">8:00 PM onward</span></div>
            </div>
            <p className="text-xs font-semibold text-emerald-300 mb-1.5">March 6, 2026 (Friday)</p>
            <div className="space-y-1 pl-2 border-l border-emerald-800">
              <div className="flex justify-between text-xs"><span className="text-slate-300">GP1 — Rank 1 to 1415</span><span className="text-slate-400">8:00 AM onward</span></div>
              <div className="flex justify-between text-xs"><span className="text-slate-300">GP2 — Rank 1 to 2061</span><span className="text-slate-400">11:00 AM onward</span></div>
              <div className="flex justify-between text-xs"><span className="text-slate-300">GP3 — Rank 1 to 1729</span><span className="text-slate-400">2:00 PM onward</span></div>
            </div>
            <p className="text-xs text-slate-500 mt-3">Senior blocks: <span className="font-mono text-slate-400">A B C D E F H J S</span></p>
          </div>
          {/* STR placeholder */}
          <div className="card border-slate-700 bg-slate-900/50 text-center py-12">
            <Clock className="w-10 h-10 text-slate-500 mb-3 mx-auto" />
            <p className="text-slate-300 font-semibold text-sm">Room availability data coming soon</p>
            <p className="text-slate-500 text-xs mt-2 max-w-xs mx-auto leading-relaxed">
              We don&apos;t have the Ladies&apos; Hostel STR table yet. Once we get it, we&apos;ll update it here!
            </p>
          </div>
        </div>

      </div>

      <p className="text-xs text-slate-600 mt-6">
        Data crowdsourced from students of VIT Vellore. Figures may change — always verify with official counselling materials.
      </p>
    </div>
  );
}
