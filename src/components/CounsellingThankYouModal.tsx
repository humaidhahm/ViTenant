"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { HeartHandshake, Sparkles, X } from "lucide-react";

const STORAGE_DISMISSED_KEY = "vitenant_2026_thanks_popup_dismissed";
const STORAGE_SUBMITTED_KEY = "vitenant_2026_thanks_popup_submitted";

const ROOM_OPTIONS = [
  "2 Bed AC",
  "2 Bed Non-AC",
  "3 Bed AC",
  "3 Bed Non-AC",
  "4 Bed AC",
  "4 Bed Non-AC",
  "6 Bed AC",
  "6 Bed Non-AC",
  "Other",
];

type NriStatus = "NRI" | "Non-NRI";
type GenderSplit = "Female" | "Non-Female";

export function CounsellingThankYouModal({ enabled }: { enabled: boolean }) {
  const { data: session, status } = useSession();
  const [show, setShow] = useState(false);
  const [rank, setRank] = useState("");
  const [nriStatus, setNriStatus] = useState<NriStatus | null>(null);
  const [genderSplit, setGenderSplit] = useState<GenderSplit | null>(null);
  const [block, setBlock] = useState("");
  const [roomConfig, setRoomConfig] = useState(ROOM_OPTIONS[0]);
  const [customRoomConfig, setCustomRoomConfig] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const userId = session?.user?.id ?? "anon";
  const dismissedKey = useMemo(() => `${STORAGE_DISMISSED_KEY}_${userId}`, [userId]);
  const submittedKey = useMemo(() => `${STORAGE_SUBMITTED_KEY}_${userId}`, [userId]);

  const selectedRoomConfig = useMemo(() => {
    if (roomConfig === "Other") return customRoomConfig.trim();
    return roomConfig;
  }, [customRoomConfig, roomConfig]);

  useEffect(() => {
    if (!enabled || status !== "authenticated" || !session?.user?.onboardingComplete) return;
    const dismissed = localStorage.getItem(dismissedKey) === "1";
    const alreadySubmitted = localStorage.getItem(submittedKey) === "1";
    if (dismissed || alreadySubmitted) return;

    const t = setTimeout(() => setShow(true), 700);
    return () => clearTimeout(t);
  }, [dismissedKey, enabled, session?.user?.onboardingComplete, status, submittedKey]);

  useEffect(() => {
    if (!enabled || status !== "authenticated" || !session?.user?.onboardingComplete) return;

    let cancelled = false;
    async function loadProfile() {
      setProfileLoading(true);
      try {
        const res = await fetch("/api/user/profile");
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        setNriStatus(data.isNri ? "NRI" : "Non-NRI");
        setGenderSplit(String(data.gender ?? "").toLowerCase() === "female" ? "Female" : "Non-Female");
      } finally {
        if (!cancelled) setProfileLoading(false);
      }
    }

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [enabled, session?.user?.onboardingComplete, status]);

  useEffect(() => {
    if (status === "unauthenticated") {
      setShow(false);
    }
  }, [status]);

  function closePopup() {
    setShow(false);
    localStorage.setItem(dismissedKey, "1");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const rankNum = Number(rank);
    const blockCode = block.trim().toUpperCase();

    if (!Number.isInteger(rankNum) || rankNum < 1 || rankNum > 20000) {
      setError("Please enter a valid rank (1 to 20000).");
      return;
    }
    if (!blockCode) {
      setError("Please enter your allotted block.");
      return;
    }
    if (!selectedRoomConfig) {
      setError("Please enter your room configuration.");
      return;
    }
    if (!nriStatus || !genderSplit) {
      setError("We couldn't load your NRI/Gender profile from the database. Please refresh and try again.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "2026 Counselling Dataset",
          title: `2026 data: Rank ${rankNum} - ${blockCode} - ${selectedRoomConfig}`,
          description: [
            "Please use this record for upcoming year counselling support and AI model training.",
            `rank=${rankNum}`,
            `nri_status=${nriStatus}`,
            `gender_split=${genderSplit}`,
            `allotted_block=${blockCode}`,
            `room_configuration=${selectedRoomConfig}`,
            "source=vitenant_popup_2026_closure",
          ].join("\n"),
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Could not submit right now. Please try again.");
        setSubmitting(false);
        return;
      }

      localStorage.setItem(submittedKey, "1");
      setSubmitted(true);
      setTimeout(() => setShow(false), 1200);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 sm:p-7 max-h-[92vh] overflow-y-auto">
        <button
          onClick={closePopup}
          aria-label="Close"
          className="absolute right-3 top-3 p-1.5 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="pr-8">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-800 bg-emerald-950/50 px-3 py-1 text-[11px] font-semibold text-emerald-300">
            <Sparkles className="w-3.5 h-3.5" />
            2026 Counselling Wrap-up
          </div>

          <h2 className="mt-3 text-xl sm:text-2xl font-bold text-white">
            Thank you for using ViTenant during the 2026 counselling session.
          </h2>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">
            We hope ViTenant helped you find a compatible roommate and make the hostel search easier.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-5">
            <StatCard value="1500+" label="User sign-ups" />
            <StatCard value="300+" label="Listings posted" />
            <StatCard value="10,000+" label="Website visits" />
          </div>

          <div className="mt-5 rounded-xl border border-blue-900/60 bg-blue-950/40 px-4 py-3 text-xs sm:text-sm text-blue-200 leading-relaxed">
            <p className="font-semibold flex items-center gap-1.5">
              <HeartHandshake className="w-4 h-4 text-blue-300" />
              Help the next batch
            </p>
            <p className="mt-1">
              Please share your final allotment details below so we can help upcoming students and improve the AI predictor.
            </p>
          </div>
        </div>

        {submitted ? (
          <div className="mt-5 rounded-xl border border-emerald-800 bg-emerald-950/40 px-4 py-4 text-sm text-emerald-200">
            Thanks for contributing. Your response has been recorded.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="label">Your Rank</label>
                <input
                  type="number"
                  min={1}
                  max={20000}
                  step={1}
                  value={rank}
                  onChange={(e) => setRank(e.target.value)}
                  placeholder="e.g. 2865"
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="label">Allotted Block</label>
                <input
                  value={block}
                  onChange={(e) => setBlock(e.target.value)}
                  placeholder="e.g. K / S / A"
                  className="input"
                  maxLength={12}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="label">NRI Status (from your profile)</label>
                <div className="input flex items-center">
                  {profileLoading ? "Loading..." : (nriStatus ?? "Not available")}
                </div>
              </div>
              <div>
                <label className="label">Gender Split (from your profile)</label>
                <div className="input flex items-center">
                  {profileLoading ? "Loading..." : (genderSplit ?? "Not available")}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="label">Room Configuration</label>
                <select
                  value={roomConfig}
                  onChange={(e) => setRoomConfig(e.target.value)}
                  className="input"
                >
                  {ROOM_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              {roomConfig === "Other" && (
                <div>
                  <label className="label">Custom Configuration</label>
                  <input
                    value={customRoomConfig}
                    onChange={(e) => setCustomRoomConfig(e.target.value)}
                    placeholder="e.g. 1 Bed AC"
                    className="input"
                    maxLength={40}
                    required
                  />
                </div>
              )}
            </div>

            {error && (
              <p className="text-sm text-red-300 bg-red-950/40 border border-red-800 rounded-lg px-3 py-2">{error}</p>
            )}

            <div className="flex flex-col-reverse sm:flex-row gap-2.5 sm:items-center sm:justify-end">
              <button
                type="button"
                onClick={closePopup}
                className="btn-secondary py-2 text-sm"
              >
                Maybe later
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary py-2 text-sm"
              >
                {submitting ? "Submitting..." : "Submit for 2027 help"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function StatCard({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-2.5">
      <p className="text-lg font-extrabold text-white">{value}</p>
      <p className="text-[11px] uppercase tracking-wide text-slate-400">{label}</p>
    </div>
  );
}
