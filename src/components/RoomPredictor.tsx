"use client";

import { useState, useEffect, useRef } from "react";
import { Search, Loader2, ExternalLink, Sparkles } from "lucide-react";

type SortKey = "block" | "prob-desc" | "prob-asc" | "ac-first" | "nac-first";

// Block display order: T → A (reverse alpha, multi-char blocks interleaved)
const BLOCK_ORDER: Record<string, number> = {
  T: 0, S: 1, R: 2,
  MX: 3, M: 4, L: 5, K: 6, J: 7, H: 8,
  G: 9, F: 10, E: 11, DX: 12, D: 13,
  C: 14, BX: 15, B: 16, A: 17,
};

const SORT_LABELS: Record<SortKey, string> = {
  "block":     "Block (T → A)",
  "prob-desc": "Most Likely",
  "prob-asc":  "Least Likely",
  "ac-first":  "AC First",
  "nac-first": "Non-AC First",
};

type SourceData = {
  [gender: string]: {
    [block: string]: {
      [roomKey: string]: string[];
    };
  };
};

type BlockData = {
  [block: string]: {
    [roomKey: string]: [number, number][]; // [rank, prob][]
  };
};

type GenderData = {
  [group: string]: BlockData;
};

type PredictionData = {
  _meta?: { trainedAt?: string };
  [gender: string]: GenderData | { trainedAt?: string } | undefined;
};

type Result = {
  block: string;
  roomKey: string;
  beds: number;
  ac: boolean;
  prob: number;
};

const GROUP_OPTIONS = ["G1", "G2", "G3", "G4"] as const;

// Which groups can access which group's rooms
const GROUP_ACCESS: Record<string, string[]> = {
  G1: ["G1"],
  G2: ["G1", "G2"],
  G3: ["G1", "G2", "G3"],
  G4: ["G4"],
};

// Blocks available per group (senior blocks only for G1/G2, all for G3)
// For now treat all blocks as accessible — the model handles rank implicitly
const SENIOR_MH_BLOCKS = new Set(["A", "B", "BX", "C", "D", "DX", "E", "F", "G", "H", "J", "K", "L", "M", "MX", "R", "T"]);
const SENIOR_LH_BLOCKS = new Set(["A", "B", "C", "D", "E", "F", "H", "J", "S"]);

function getProbAtRank(points: [number, number][], rank: number): number {
  if (!points || points.length === 0) return 0;
  // Points are every 10 ranks from 1–9500
  // Find nearest index
  // RANK_STEP=1: index is simply rank-1
  const idx = Math.min(Math.max(rank - 1, 0), points.length - 1);
  return points[idx][1];
}

function confidenceLabel(prob: number): { label: string; color: string } {
  if (prob >= 0.8)  return { label: "Very likely",  color: "text-emerald-400" };
  if (prob >= 0.6)  return { label: "Likely",        color: "text-teal-400"   };
  if (prob >= 0.4)  return { label: "Possible",      color: "text-yellow-400" };
  if (prob >= 0.2)  return { label: "Unlikely",      color: "text-orange-400" };
  return               { label: "Very unlikely", color: "text-red-400"    };
}

function barColor(prob: number): string {
  if (prob >= 0.8) return "bg-emerald-500";
  if (prob >= 0.6) return "bg-teal-500";
  if (prob >= 0.4) return "bg-yellow-500";
  if (prob >= 0.2) return "bg-orange-500";
  return "bg-red-600";
}

export default function RoomPredictor({ initialRank, isNri }: { initialRank?: number | null; isNri?: boolean }) {
  const [data, setData]         = useState<PredictionData | null>(null);
  const [sources, setSources]   = useState<SourceData | null>(null);
  const [loading, setLoading]   = useState(true);
  const [rank, setRank]         = useState(initialRank ? String(initialRank) : "");
  const [nriWarning, setNriWarning] = useState(!!isNri);
  const [generalWarning, setGeneralWarning] = useState(!isNri);
  const [gender, setGender]     = useState<"M" | "F">("M");
  const [group, setGroup]       = useState<"G1" | "G2" | "G3" | "G4">("G3");
  const [results, setResults]   = useState<Result[] | null>(null);
  const [minProb, setMinProb]   = useState(0.3);
  const [sort, setSort]         = useState<SortKey>("block");
  const [bedTab, setBedTab]       = useState<number | null>(3);
  const [openSource, setOpenSource] = useState<string | null>(null);
  const sourceRef = useRef<HTMLDivElement>(null);
  // feedback: key = "block__roomKey", value = signal sent
  const [feedbackSent, setFeedbackSent] = useState<Record<string, string>>({});

  useEffect(() => {
    Promise.all([
      fetch("/predictions.json").then((r) => r.json()),
      fetch("/sources.json").then((r) => r.json()),
    ])
      .then(([pred, src]) => { setData(pred); setSources(src); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  // Auto-predict once data loads if an initial rank was provided
  useEffect(() => {
    if (!loading && data && initialRank) {
      predict();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, data]);

  // Close popover on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (sourceRef.current && !sourceRef.current.contains(e.target as Node)) {
        setOpenSource(null);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  function sendFeedback(block: string, roomKey: string, signal: "too_high" | "too_low") {
    const key = `${block}__${roomKey}`;
    if (feedbackSent[key]) return;
    const rankNum = parseInt(rank);
    if (isNaN(rankNum)) return;
    const [bedsStr, acStr] = roomKey.split("_");
    setFeedbackSent((prev) => ({ ...prev, [key]: signal }));
    fetch("/api/room-feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rank: rankNum,
        gender,
        group,
        block,
        beds: parseInt(bedsStr),
        ac: acStr === "AC",
        signal,
      }),
    }).catch(() => {/* silent */});
  }

  function predict() {
    const rankNum = parseInt(rank);
    if (!data || isNaN(rankNum) || rankNum < 1 || rankNum > 9500) return;

    const genderData = data[gender] as GenderData | undefined;
    if (!genderData) return;

    const groupData = genderData[group] as BlockData | undefined;
    if (!groupData) return;

    const accessGroups  = GROUP_ACCESS[group];
    const seniorBlocks  = gender === "M" ? SENIOR_MH_BLOCKS : SENIOR_LH_BLOCKS;

    // G1 = only senior blocks; G2/G3 = can pick senior too; G4 = own blocks only
    // For simplicity: G1/G4 senior only, G2/G3 all
    const useOnlySenior = group === "G1" || group === "G4";

    const out: Result[] = [];

    for (const [block, roomMap] of Object.entries(groupData)) {
      if (useOnlySenior && !seniorBlocks.has(block)) continue;

      for (const [roomKey, points] of Object.entries(roomMap)) {
        const prob = getProbAtRank(points, rankNum);
        if (prob < 0.05) continue; // skip near-impossible

        const [bedsStr, acStr] = roomKey.split("_");
        out.push({
          block,
          roomKey,
          beds: parseInt(bedsStr),
          ac:   acStr === "AC",
          prob,
        });
      }
    }

    setResults(out);
    setBedTab(3);
  }

  // ── Derived display data ────────────────────────────────────────────────────
  // All bed counts present in filtered results
  const colBeds: number[] = results
    ? [...new Set(results.filter((r) => r.prob >= minProb).map((r) => r.beds))].sort((a, b) => a - b)
    : [];

  // Active tab — default to first available
  const activeBed: number | null = bedTab !== null && colBeds.includes(bedTab)
    ? bedTab
    : colBeds[0] ?? null;

  // Rows for active tab: block → { AC?, NAC? }
  type CellInfo = { prob: number; roomKey: string };
  const rowMap: Record<string, Partial<Record<"AC" | "NAC", CellInfo>>> = {};

  if (results && activeBed !== null) {
    results.forEach((r) => {
      if (r.prob < minProb || r.beds !== activeBed) return;
      if (!rowMap[r.block]) rowMap[r.block] = {};
      rowMap[r.block][r.ac ? "AC" : "NAC"] = { prob: r.prob, roomKey: r.roomKey };
    });
  }

  // Sort blocks
  const blockRows: string[] = Object.keys(rowMap).sort((a, b) => {
    if (sort === "block") return (BLOCK_ORDER[a] ?? 99) - (BLOCK_ORDER[b] ?? 99);
    const maxProb = (bl: string) => Math.max(0, ...(Object.values(rowMap[bl]).map((c) => c?.prob ?? 0)));
    const maxAC   = (bl: string) => rowMap[bl]["AC"]?.prob  ?? 0;
    const maxNAC  = (bl: string) => rowMap[bl]["NAC"]?.prob ?? 0;
    if (sort === "prob-desc") return maxProb(b) - maxProb(a);
    if (sort === "prob-asc")  return maxProb(a) - maxProb(b);
    if (sort === "ac-first")  return maxAC(b) - maxAC(a);
    if (sort === "nac-first") return maxNAC(b) - maxNAC(a);
    return 0;
  });

  return (
    <>
      {/* NRI warning modal — shown on every visit for NRI users */}
      {nriWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
          <div className="bg-slate-900 border border-orange-700 rounded-2xl max-w-sm w-full p-6 shadow-2xl">
            <div className="flex items-start gap-3 mb-4">
              <span className="text-2xl leading-none">⚠️</span>
              <div>
                <h2 className="text-white font-bold text-base mb-1">Not designed for NRI students</h2>
                <p className="text-slate-400 text-sm leading-relaxed">
                  This predictor is trained on Reddit posts from general-category students. We don&apos;t have enough NRI counselling data from r/VIT to make accurate predictions for NRI ranks.
                </p>
                <p className="text-orange-300 text-sm mt-2 font-medium">
                  Results shown will not reflect your actual NRI allotment chances.
                </p>
              </div>
            </div>
            <button
              onClick={() => setNriWarning(false)}
              className="w-full mt-1 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-sm font-semibold transition-colors"
            >
              I understand, continue anyway
            </button>
          </div>
        </div>
      )}

      {/* General disclaimer — shown on every visit for regular students */}
      {generalWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
          <div className="bg-slate-900 border border-orange-700 rounded-2xl max-w-sm w-full p-6 shadow-2xl">
            <div className="flex items-start gap-3 mb-4">
              <Sparkles className="w-5 h-5 mt-0.5 text-orange-400 shrink-0" />
              <div>
                <h2 className="text-white font-bold text-base mb-1">AI Predictor — Read before using</h2>
                <p className="text-slate-400 text-sm leading-relaxed">
                  This tool is trained on crowd-sourced Reddit posts from r/VIT. We&apos;ve put care into making it as accurate as possible, but predictions are statistical estimates — not guarantees.
                </p>
                <p className="text-orange-300 text-sm mt-2 font-medium">
                  Do not use this as your final basis for decisions during counselling. Always verify with official VIT sources.
                </p>
                <p className="text-slate-500 text-xs mt-2">
                  ViTenant is not affiliated with VIT and takes no responsibility for allotment outcomes.
                </p>
              </div>
            </div>
            <button
              onClick={() => setGeneralWarning(false)}
              className="w-full mt-1 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-sm font-semibold transition-colors"
            >
              Got it, show my predictions
            </button>
          </div>
        </div>
      )}
    <div className="card border-indigo-900/60 bg-indigo-950/20 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-1 h-5 rounded-full bg-indigo-400" />
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          Room Predictor
          <span className="badge bg-indigo-950 border border-indigo-800 text-indigo-300">beta</span>
        </h3>
        <span className="ml-auto text-[10px] text-slate-500">
          Trained on r/VIT data
          {data?._meta?.trainedAt && (
            <> · updated {new Date(data._meta.trainedAt).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })}</>
          )}
        </span>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-slate-400 text-sm py-4">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading model…
        </div>
      ) : !data ? (
        <p className="text-red-400 text-sm">Failed to load prediction data.</p>
      ) : (
        <>
          {/* Inputs */}
          <div className="flex flex-wrap gap-3 mb-4">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-slate-400">NCGPA Rank</label>
              <input
                type="number"
                min={1} max={9500}
                placeholder="e.g. 400"
                value={rank}
                onChange={(e) => setRank(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && predict()}
                className="w-32 px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-600 text-white text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-slate-400">Hostel</label>
              <div className="flex rounded-lg overflow-hidden border border-slate-600 text-sm">
                {(["M", "F"] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => { setGender(g); setResults(null); }}
                    className={`px-3 py-1.5 transition-colors ${gender === g ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-400 hover:bg-slate-700"}`}
                  >
                    {g === "M" ? "MH" : "LH"}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-slate-400">Group</label>
              <div className="flex rounded-lg overflow-hidden border border-slate-600 text-sm">
                {GROUP_OPTIONS.map((g) => (
                  <button
                    key={g}
                    onClick={() => { setGroup(g); setResults(null); }}
                    className={`px-2.5 py-1.5 transition-colors ${group === g ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-400 hover:bg-slate-700"}`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1 justify-end">
              <label className="text-[11px] text-slate-400 opacity-0">go</label>
              <button
                onClick={predict}
                disabled={!rank || isNaN(parseInt(rank))}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors"
              >
                <Search className="w-3.5 h-3.5" />
                Predict
              </button>
            </div>
          </div>

          {/* ── Results ── */}
          {results !== null && (() => {
            const pillBase = "px-2.5 py-0.5 rounded-full text-xs font-medium border transition-colors cursor-pointer";
            const pillOn   = "bg-indigo-700 border-indigo-500 text-white";
            const pillOff  = "bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-300";
            return (
              <>
                {/* Sort + Min% */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-4">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] text-slate-500 shrink-0">Sort:</span>
                    {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
                      <button key={key} onClick={() => setSort(key)}
                        className={`${pillBase} ${sort === key ? pillOn : pillOff}`}>
                        {SORT_LABELS[key]}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 ml-auto flex-wrap">
                    <span className="text-[11px] text-slate-500 shrink-0">Min %:</span>
                    {[0.2, 0.4, 0.6, 0.8].map((v) => (
                      <button key={v} onClick={() => setMinProb(v)}
                        className={`${pillBase} ${minProb === v ? pillOn : pillOff}`}>
                        {v * 100}%
                      </button>
                    ))}
                  </div>
                </div>

                {colBeds.length === 0 ? (
                  <p className="text-slate-500 text-sm py-3 text-center">
                    No results above {Math.round(minProb * 100)}% — try lowering the threshold.
                  </p>
                ) : (
                  <div ref={sourceRef}>
                    {/* Bed tabs */}
                    <div className="flex gap-1.5 flex-wrap mb-4">
                      {colBeds.map((b) => (
                        <button
                          key={b}
                          onClick={() => { setBedTab(b); setOpenSource(null); }}
                          className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                            activeBed === b
                              ? "bg-indigo-700 border-indigo-500 text-white"
                              : "bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-300"
                          }`}
                        >
                          {b}-bed
                        </button>
                      ))}
                    </div>

                    {/* Flat list for active bed count */}
                    <div className="space-y-1.5">
                      {blockRows.map((block) => {
                        const cell = rowMap[block];
                        return (
                          <div key={block} className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-slate-800/40 hover:bg-slate-800/70 transition-colors">
                            {/* Block name */}
                            <span className="text-white font-bold text-sm w-10 shrink-0">{block}</span>

                            {/* AC + NAC chips */}
                            <div className="flex gap-2 flex-1">
                              {(["AC", "NAC"] as const).map((acKey) => {
                                const info = cell[acKey];
                                if (!info) return null;
                                const { color } = confidenceLabel(info.prob);
                                const pct = (info.prob * 100).toFixed(1);
                                const roomKey = `${activeBed}_${acKey}`;
                                const srcUrls = sources?.[gender]?.[block]?.[roomKey] ?? [];
                                const sourceKey = `${block}__${roomKey}`;
                                const isOpen = openSource === sourceKey;
                                return (
                                  <div key={acKey} className="relative">
                                    <div className="flex items-center gap-1.5 bg-slate-700/60 rounded-lg px-2.5 py-1.5">
                                      <span className="text-slate-400 text-[10px] font-medium">{acKey}</span>
                                      <span className={`font-bold text-sm ${color}`}>{pct}%</span>
                                      {/* mini bar */}
                                      <div className="w-12 h-1 rounded-full bg-slate-600 overflow-hidden">
                                        <div className={`h-full ${barColor(info.prob)}`} style={{ width: `${pct}%` }} />
                                      </div>
                                      {srcUrls.length > 0 && (
                                        <button
                                          onClick={() => setOpenSource(isOpen ? null : sourceKey)}
                                          className="text-slate-500 hover:text-indigo-400 transition-colors ml-0.5"
                                        >
                                          <ExternalLink className="w-3 h-3" />
                                        </button>
                                      )}
                                      {/* Feedback buttons */}
                                      {(() => {
                                        const fbKey = `${block}__${roomKey}`;
                                        const sent = feedbackSent[fbKey];
                                        if (sent) return (
                                          <span className="text-[9px] text-slate-500 ml-1">{sent === "too_high" ? "↓ noted" : "↑ noted"}</span>
                                        );
                                        return (
                                          <div className="flex gap-0.5 ml-1">
                                            <button
                                              onClick={() => sendFeedback(block, roomKey, "too_high")}
                                              title="% is too high"
                                              className="text-[9px] px-1 py-0.5 rounded text-slate-500 hover:text-orange-400 hover:bg-orange-950/40 transition-colors leading-none"
                                            >↓</button>
                                            <button
                                              onClick={() => sendFeedback(block, roomKey, "too_low")}
                                              title="% is too low"
                                              className="text-[9px] px-1 py-0.5 rounded text-slate-500 hover:text-emerald-400 hover:bg-emerald-950/40 transition-colors leading-none"
                                            >↑</button>
                                          </div>
                                        );
                                      })()}
                                    </div>
                                    {isOpen && (
                                      <div className="absolute top-full mt-1 left-0 z-50 w-72 bg-slate-900 border border-slate-700 rounded-lg shadow-xl p-2 space-y-1">
                                        <p className="text-[10px] text-slate-500 px-1 pb-1 border-b border-slate-800">
                                          Sources · {block} {activeBed}b {acKey}
                                        </p>
                                        {srcUrls.map((url, j) => (
                                          <a key={j} href={url} target="_blank" rel="noopener noreferrer"
                                            className="flex items-center gap-1.5 text-[11px] text-indigo-400 hover:text-indigo-300 px-1 py-0.5 rounded hover:bg-slate-800 truncate transition-colors">
                                            <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                                            <span className="truncate">{url.replace("https://www.reddit.com", "").replace("https://reddit.com", "")}</span>
                                          </a>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <p className="text-[10px] text-slate-600 mt-3 leading-relaxed">
                  Predictions are based on r/VIT Reddit posts and may not reflect real-time seat availability.
                  Actual allotment depends on your exact slot time and remaining inventory.
                  {" "}<span className="text-slate-700">↑ / ↓ = rate a prediction to improve the model.</span>
                </p>
              </>
            );
          })()}
        </>
      )}
    </div>
    </>
  );
}
