"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Home } from "lucide-react";
import Stepper, { Step } from "@/components/Stepper";

const YEARS: { value: number; label: string; note?: string }[] = [
  { value: 1, label: "1st Year" },
  { value: 2, label: "2nd Year" },
  { value: 3, label: "3rd Year" },
  { value: 4, label: "4th Year" },
  { value: 5, label: "5th Year", note: "M.Tech" },
];

const GENDERS = [
  { value: "Male", label: "Male", active: "bg-blue-600 border-blue-500 text-white" },
  { value: "Female", label: "Female", active: "bg-pink-600 border-pink-500 text-white" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { update } = useSession();

  const [currentStep, setCurrentStep] = useState(1);
  const [yearOfStudy, setYearOfStudy] = useState<number | null>(null);
  const [gender, setGender]           = useState("");
  const [isNri, setIsNri]             = useState<boolean | null>(null);
  const [cgpa, setCgpa]               = useState("");
  const [cgpaError, setCgpaError]     = useState("");
  const [rank, setRank]               = useState("");
  const [rankError, setRankError]     = useState("");
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState("");

  // Gate "Continue" per step
  const canAdvance =
    currentStep === 1 ? yearOfStudy !== null :
    currentStep === 2 ? gender !== ""        :
    currentStep === 3 ? isNri !== null       :
    currentStep === 4 ? rank !== "" && rankError === "" :
    currentStep === 5 ? cgpa !== "" && cgpaError === "" : false;

  async function handleFinish() {
    if (!yearOfStudy || !gender || isNri === null) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          yearOfStudy,
          gender,
          isNri,
          cgpa: Number(cgpa),
          counsellingRank: Number(rank),
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Something went wrong.");
        setLoading(false);
        return;
      }
      await update();
      router.push("/dashboard");
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#020308] px-4 py-12">
      {/* Header */}
      <div className="text-center mb-8">
        <Home className="w-11 h-11 text-blue-400 mx-auto mb-3" />
        <h1 className="text-3xl font-bold text-white">Welcome to ViTenant</h1>
        <p className="text-slate-400 mt-2 text-sm">A few quick questions before you dive in.</p>
      </div>

      <div className="w-full max-w-2xl">
        <Stepper
          onStepChange={setCurrentStep}
          onFinalStepCompleted={handleFinish}
          contentClassName="text-center"
          nextButtonProps={{ disabled: !canAdvance || loading }}
          nextButtonText="Continue"
          backButtonText="Back"
        >
          {/* ── Step 1: Year of Study ──────────────────── */}
          <Step>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-1">Step 1 of 5</p>
            <h2 className="text-xl font-bold text-white mb-1">Year of Study</h2>
            <p className="text-sm text-slate-400 mb-5">Which year are you currently in?</p>
            <div className="grid grid-cols-3 gap-2">
              {YEARS.slice(0, 3).map((y) => (
                <button
                  key={y.value}
                  type="button"
                  onClick={() => setYearOfStudy(y.value)}
                  className={`flex flex-col items-center justify-center py-3 rounded-xl text-sm font-semibold border transition-all text-center ${
                    yearOfStudy === y.value
                      ? "bg-blue-600 border-blue-500 text-white"
                      : "bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500"
                  }`}
                >
                  {y.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {YEARS.slice(3).map((y) => (
                <button
                  key={y.value}
                  type="button"
                  onClick={() => setYearOfStudy(y.value)}
                  className={`flex flex-col items-center justify-center py-3 rounded-xl text-sm font-semibold border transition-all text-center ${
                    yearOfStudy === y.value
                      ? "bg-blue-600 border-blue-500 text-white"
                      : "bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500"
                  }`}
                >
                  {y.label}
                  {y.note && (
                    <span className="text-[10px] font-normal opacity-60 leading-none mt-0.5">{y.note}</span>
                  )}
                </button>
              ))}
            </div>
          </Step>

          {/* ── Step 2: Gender ────────────────────────── */}
          <Step>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-1">Step 2 of 5</p>
            <h2 className="text-xl font-bold text-white mb-1">Your Gender</h2>
            <p className="text-sm text-slate-400 mb-5">This helps us match compatible roommates.</p>
            <div className="grid grid-cols-2 gap-3">
              {GENDERS.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => setGender(g.value)}
                  className={`py-4 rounded-xl text-sm font-semibold border transition-all ${
                    gender === g.value
                      ? g.active
                      : "bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </Step>

          {/* ── Step 3: NRI Status ───────────────────── */}
          <Step>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-1">Step 3 of 5</p>
            <h2 className="text-xl font-bold text-white mb-1">NRI Status</h2>
            <p className="text-sm text-slate-400 mb-1">Are you an NRI student?</p>
            <p className="text-xs text-slate-500 mb-5">
              NRI students are matched within the NRI pool. Non-NRI students can still contact NRI listings.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsNri(true)}
                className={`py-4 rounded-xl text-sm font-semibold border transition-all ${
                  isNri === true
                    ? "bg-amber-600 border-amber-500 text-white"
                    : "bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500"
                }`}
              >
                Yes, I&apos;m NRI
              </button>
              <button
                type="button"
                onClick={() => setIsNri(false)}
                className={`py-4 rounded-xl text-sm font-semibold border transition-all ${
                  isNri === false
                    ? "bg-blue-600 border-blue-500 text-white"
                    : "bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500"
                }`}
              >
                No, not NRI
              </button>
            </div>
          </Step>

          {/* ── Step 4: Counselling Rank ─────────────── */}
          <Step>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-1">Step 4 of 5</p>
            <h2 className="text-xl font-bold text-white mb-1">Counselling Rank</h2>
            <p className="text-sm text-slate-400 mb-1">Required — your VIT all-India counselling rank.</p>
            <p className="text-xs text-slate-500 mb-5">
              Must be 7500 or below. This helps with roommate compatibility matching.
            </p>
            <input
              type="number"
              min="1"
              max="7500"
              step="1"
              value={rank}
              onChange={(e) => {
                const val = e.target.value;
                setRank(val);
                if (val === "") {
                  setRankError("");
                } else {
                  const n = Number(val);
                  setRankError(!Number.isInteger(n) || n < 1 ? "Rank must be a positive integer." : n > 7500 ? "Rank must be 7500 or below." : "");
                }
              }}
              placeholder="e.g. 3240  (1 – 7500)"
              className="input"
            />
            {rankError && <p className="text-red-400 text-xs mt-2">{rankError}</p>}
          </Step>

          {/* ── Step 5: CGPA (required) ──────────────── */}
          <Step>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-1">Step 5 of 5</p>
            <h2 className="text-xl font-bold text-white mb-1">Your CGPA</h2>
            <p className="text-sm text-slate-400 mb-1">Required — this helps others know your academic standing.</p>
            <p className="text-xs text-slate-500 mb-5">
              Your CGPA will appear as a flair on your listings.
            </p>
            <input
              type="number"
              min="0"
              max="10"
              step="0.01"
              value={cgpa}
              onChange={(e) => {
                const val = e.target.value;
                setCgpa(val);
                if (val === "") {
                  setCgpaError("");
                } else {
                  const n = Number(val);
                  setCgpaError(isNaN(n) || n < 0 || n > 10 ? "CGPA must be between 0 and 10." : "");
                }
              }}
              placeholder="e.g. 8.75  (0 – 10)"
              className="input"
            />
            {cgpaError && <p className="text-red-400 text-xs mt-2">{cgpaError}</p>}
            {loading && (
              <div className="mt-5 flex items-center justify-center gap-2 text-sm text-slate-400">
                <span className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                Setting up your profile…
              </div>
            )}
            {error && (
              <p className="mt-4 text-red-400 text-sm bg-red-950 border border-red-900 rounded-lg px-4 py-3">{error}</p>
            )}
          </Step>
        </Stepper>
      </div>
    </div>
  );
}
