"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { GraduationCap } from "lucide-react";

export function CgpaPromptModal() {
  const { data: session, status, update } = useSession();
  const [show, setShow] = useState(false);
  const [cgpa, setCgpa] = useState("");
  const [cgpaError, setCgpaError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    // Only run for logged-in, onboarded users
    if (status !== "authenticated" || !session?.user?.onboardingComplete) return;

    async function checkCgpa() {
      try {
        const res = await fetch("/api/user/profile");
        if (!res.ok) return;
        const data = await res.json();
        if (data.cgpa === null || data.cgpa === undefined) {
          setShow(true);
        }
      } catch {}
    }
    checkCgpa();
  }, [status, session?.user?.onboardingComplete]);

  function handleChange(val: string) {
    setCgpa(val);
    if (val === "") {
      setCgpaError("CGPA is required.");
    } else {
      const n = Number(val);
      setCgpaError(isNaN(n) || n < 0 || n > 10 ? "CGPA must be between 0 and 10." : "");
    }
  }

  async function handleSave() {
    if (!cgpa || cgpaError) return;
    setSaving(true);
    setSaveError("");
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cgpa: Number(cgpa) }),
      });
      if (!res.ok) {
        const d = await res.json();
        setSaveError(d.error ?? "Something went wrong.");
        setSaving(false);
        return;
      }
      await update();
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
      <div className="w-full max-w-sm bg-slate-900 border border-transparent rounded-2xl shadow-2xl p-6">
        {/* Icon + heading */}
        <div className="flex flex-col items-center text-center mb-5">
          <div className="w-12 h-12 rounded-full bg-blue-600/20 flex items-center justify-center mb-3">
            <GraduationCap className="w-6 h-6 text-blue-400" />
          </div>
          <h2 className="text-lg font-bold text-white">One quick thing</h2>
          <p className="text-sm text-slate-400 mt-1">
            We now require your CGPA to maintain listing quality. It&apos;ll appear as a flair on your posts.
          </p>
        </div>

        {/* Input */}
        <input
          type="number"
          min="0"
          max="10"
          step="0.01"
          value={cgpa}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Enter your CGPA  (0 – 10)"
          autoFocus
          className="input w-full text-center text-lg font-semibold"
        />
        {cgpaError && <p className="text-red-400 text-xs mt-2 text-center">{cgpaError}</p>}
        {saveError && <p className="text-red-400 text-xs mt-2 text-center">{saveError}</p>}

        {/* Save button */}
        <button
          onClick={handleSave}
          disabled={!cgpa || !!cgpaError || saving}
          className="mt-4 w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors"
        >
          {saving ? "Saving…" : "Save CGPA"}
        </button>

        <p className="text-xs text-slate-600 text-center mt-3">
          You can update this any time in Settings.
        </p>
      </div>
    </div>
  );
}
