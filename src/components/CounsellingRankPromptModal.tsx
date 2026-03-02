"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";

const SKIP_KEY = "counsellingRankSkipped";

export function CounsellingRankPromptModal() {
  const { data: session, status } = useSession();
  const [show, setShow] = useState(false);
  const [rank, setRank] = useState("");
  const [rankError, setRankError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (status !== "authenticated" || !session?.user?.onboardingComplete) return;
    // Don't show if user already skipped
    if (typeof window !== "undefined" && localStorage.getItem(SKIP_KEY)) return;

    async function check() {
      try {
        const res = await fetch("/api/user/profile");
        if (!res.ok) return;
        const data = await res.json();
        // Only show if cgpa is set but counsellingRank isn't
        if (data.cgpa != null && (data.counsellingRank === null || data.counsellingRank === undefined)) {
          setShow(true);
        }
      } catch {}
    }
    check();
  }, [status, session?.user?.onboardingComplete]);

  function handleChange(val: string) {
    setRank(val);
    if (val === "") {
      setRankError("");
      return;
    }
    const n = Number(val);
    setRankError(!Number.isInteger(n) || n < 1 ? "Rank must be a positive whole number." : "");
  }

  function handleSkip() {
    if (typeof window !== "undefined") localStorage.setItem(SKIP_KEY, "1");
    setShow(false);
  }

  async function handleSave() {
    if (!rank || rankError) return;
    setSaving(true);
    setSaveError("");
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ counsellingRank: Number(rank) }),
      });
      if (!res.ok) {
        const d = await res.json();
        setSaveError(d.error ?? "Something went wrong.");
        setSaving(false);
        return;
      }
      setShow(false);
    } catch {
      setSaveError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6">
        <div className="flex flex-col items-center text-center mb-5">
          <div className="w-12 h-12 rounded-full bg-fuchsia-600/20 flex items-center justify-center mb-3">
            <Trophy className="w-6 h-6 text-fuchsia-400" />
          </div>
          <h2 className="text-lg font-bold text-white">Got your 2025 counselling rank?</h2>
          <p className="text-sm text-slate-400 mt-1">
            Your rank will show as a flair on listings — more useful than CGPA for finding compatible roommates.
          </p>
        </div>

        <input
          type="number"
          min="1"
          step="1"
          value={rank}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Enter your 2025 counselling rank"
          autoFocus
          className="input w-full text-center text-lg font-semibold"
        />
        {rankError && <p className="text-red-400 text-xs mt-2 text-center">{rankError}</p>}
        {saveError && <p className="text-red-400 text-xs mt-2 text-center">{saveError}</p>}

        <button
          onClick={handleSave}
          disabled={!rank || !!rankError || saving}
          className="mt-4 w-full py-2.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors"
        >
          {saving ? "Saving…" : "Save Rank"}
        </button>

        <button
          onClick={handleSkip}
          className="mt-2 w-full py-2 rounded-xl text-slate-500 hover:text-slate-300 text-sm transition-colors"
        >
          Skip — I don&apos;t have one
        </button>
      </div>
    </div>
  );
}
