"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { HeartHandshake, Sparkles, X } from "lucide-react";

const STORAGE_SUBMITTED_KEY = "vitenant_2026_thanks_popup_submitted";
const STORAGE_COOLDOWN_KEY = "vitenant_2026_thanks_popup_cooldown_until";
const MAYBE_LATER_DELAY_MS = 30 * 60 * 1000;
const OPEN_MODAL_EVENT = "vitenant:open-2027-feedback-modal";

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

type BlockOption = { code: string; name: string };

const MEN_2026_BLOCKS: BlockOption[] = [
  { code: "A", name: "Albert Einstein" },
  { code: "B", name: "Swami Vivekananda" },
  { code: "BX", name: "Swami Vivekananda (Annex)" },
  { code: "C", name: "Rabindranath Tagore" },
  { code: "D", name: "Nelson Mandela" },
  { code: "DX", name: "Nelson Mandela (Annex)" },
  { code: "E", name: "Sir C. V. Raman" },
  { code: "F", name: "Ramanujam" },
  { code: "G", name: "Socrates" },
  { code: "H", name: "John F. Kennedy" },
  { code: "J", name: "John F. Kennedy (J Wing)" },
  { code: "K", name: "Dr. Sarvepalli Radhakrishnan" },
  { code: "L", name: "Netaji Subhas Chandra Bose" },
  { code: "M", name: "Quaid-E-Millat Muhammad Ismail" },
  { code: "R", name: "M. Karunanidhi" },
  { code: "T", name: "Jagdish Chandra Bose" },
];

const LADIES_2026_BLOCKS: BlockOption[] = [
  { code: "A", name: "A Block" },
  { code: "B", name: "B Block" },
  { code: "C", name: "C Block" },
  { code: "D", name: "D Block" },
  { code: "E", name: "E Block" },
  { code: "F", name: "F Block" },
  { code: "H", name: "H Block" },
  { code: "J", name: "J Block" },
  { code: "S", name: "S Block Deluxe" },
];

type NriStatus = "NRI" | "Non-NRI";
type GenderSplit = "Female" | "Male";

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
  const submittedKey = useMemo(() => `${STORAGE_SUBMITTED_KEY}_${userId}`, [userId]);
  const cooldownKey = useMemo(() => `${STORAGE_COOLDOWN_KEY}_${userId}`, [userId]);
  const availableBlocks = useMemo(
    () => (genderSplit === "Female" ? LADIES_2026_BLOCKS : MEN_2026_BLOCKS),
    [genderSplit]
  );

  const selectedRoomConfig = useMemo(() => {
    if (roomConfig === "Other") return customRoomConfig.trim();
    return roomConfig;
  }, [customRoomConfig, roomConfig]);

  useEffect(() => {
    if (!enabled || status !== "authenticated" || !session?.user?.onboardingComplete) return;
    const alreadySubmitted = localStorage.getItem(submittedKey) === "1";
    setSubmitted(alreadySubmitted);

    if (!alreadySubmitted) {
      const cooldownUntil = Number(localStorage.getItem(cooldownKey) ?? "0");
      if (Number.isFinite(cooldownUntil) && cooldownUntil > Date.now()) return;
      localStorage.removeItem(cooldownKey);
    }

    const t = setTimeout(() => setShow(true), 700);
    return () => clearTimeout(t);
  }, [cooldownKey, enabled, session?.user?.onboardingComplete, status, submittedKey]);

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
        setGenderSplit(String(data.gender ?? "").toLowerCase() === "female" ? "Female" : "Male");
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

  useEffect(() => {
    function handleForceOpen() {
      localStorage.removeItem(cooldownKey);
      setSubmitted(localStorage.getItem(submittedKey) === "1");
      setError("");
      setShow(true);
    }

    window.addEventListener(OPEN_MODAL_EVENT, handleForceOpen);
    return () => window.removeEventListener(OPEN_MODAL_EVENT, handleForceOpen);
  }, [cooldownKey, submittedKey]);

  useEffect(() => {
    if (block && !availableBlocks.some((b) => b.code === block)) {
      setBlock("");
    }
  }, [availableBlocks, block]);

  function closePopup() {
    setShow(false);
  }

  function maybeLater() {
    setShow(false);
    localStorage.setItem(cooldownKey, String(Date.now() + MAYBE_LATER_DELAY_MS));
    window.setTimeout(() => {
      if (localStorage.getItem(submittedKey) === "1") return;
      const cooldownUntil = Number(localStorage.getItem(cooldownKey) ?? "0");
      if (!Number.isFinite(cooldownUntil) || cooldownUntil <= Date.now()) {
        localStorage.removeItem(cooldownKey);
        setShow(true);
      }
    }, MAYBE_LATER_DELAY_MS + 250);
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
      const res = await fetch("/api/counselling-helper-2027", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rank: rankNum,
          nriStatus,
          genderSplit,
          allottedBlock: blockCode,
          roomConfiguration: selectedRoomConfig,
          source: "vitenant_popup_2027_feedback",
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
      <div className="relative w-full max-w-5xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-4 sm:p-5 md:p-6 max-h-[95vh] overflow-y-auto md:max-h-none md:overflow-visible">
        <button
          onClick={closePopup}
          aria-label="Close"
          className="absolute right-3 top-3 p-1.5 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="pr-7">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-800 bg-emerald-950/50 px-3 py-1 text-[11px] font-semibold text-emerald-300">
            <Sparkles className="w-3.5 h-3.5" />
            2026 Counselling Wrap-up
          </div>

          <h2 className="mt-2.5 text-xl sm:text-2xl font-bold text-white leading-tight">
            Thank you for using ViTenant during the 2026 counselling session.
          </h2>
          <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
            We hope ViTenant helped you find a compatible roommate and make the hostel search easier.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-3.5">
            <StatCard value="1500+" label="User sign-ups" valueClass="text-emerald-300" />
            <StatCard value="300+" label="Listings posted" valueClass="text-sky-300" />
            <StatCard value="10,000+" label="Website visits" valueClass="text-fuchsia-300" />
          </div>

          <div className="mt-3.5 rounded-xl border border-blue-900/60 bg-blue-950/40 px-3.5 py-2.5 text-xs sm:text-sm text-blue-200 leading-relaxed">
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
          <div className="mt-3.5 rounded-xl border border-emerald-800 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-200">
            Thank you for submitting your 2027 counselling helper response. Your response has been recorded.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-3.5 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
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
                <select
                  value={block}
                  onChange={(e) => setBlock(e.target.value)}
                  className="input"
                  required
                >
                  <option value="">Select block</option>
                  {availableBlocks.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.code} - {opt.name}
                    </option>
                  ))}
                </select>
              </div>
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
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <div>
                <label className="label">NRI Status</label>
                <div className="input flex items-center">
                  {profileLoading ? "Loading..." : (nriStatus ?? "Not available")}
                </div>
              </div>
              <div>
                <label className="label">Gender Split</label>
                <div className="input flex items-center">
                  {profileLoading ? "Loading..." : (genderSplit ?? "Not available")}
                </div>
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
                onClick={maybeLater}
                className="btn-secondary py-2 text-sm"
              >
                Maybe later
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary py-2 text-sm"
              >
                {submitting ? "Submitting..." : "Submit"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function StatCard({ value, label, valueClass }: { value: string; label: string; valueClass: string }) {
  return (
    <div className="rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-2">
      <p className={`text-lg font-extrabold ${valueClass}`}>{value}</p>
      <p className="text-[11px] uppercase tracking-wide text-slate-400">{label}</p>
    </div>
  );
}
