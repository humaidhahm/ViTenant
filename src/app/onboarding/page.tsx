"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Home } from "lucide-react";

const YEARS = [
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
  const [yearOfStudy, setYearOfStudy] = useState<number | null>(null);
  const [gender, setGender] = useState("");
  const [isNri, setIsNri] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loadingTip] = useState(() => [
    "Finding your perfect match…",
    "Setting up your profile…",
    "Almost ready…",
    "Connecting you to campus…",
  ][Math.floor(Math.random() * 4)]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!yearOfStudy || !gender || isNri === null) {
      setError("Please fill in all fields.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ yearOfStudy, gender, isNri }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Something went wrong.");
        setLoading(false);
        return;
      }
      // Refresh the JWT token so onboardingComplete becomes true, then redirect
      await update();
      router.push("/dashboard");
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <Home className="w-12 h-12 text-blue-400 mx-auto mb-3" />
          <h1 className="text-3xl font-bold text-white">Welcome to ViTenant</h1>
          <p className="text-slate-400 mt-2">Tell us a bit about yourself to get started.</p>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-6">
          {/* Year of Study */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-3">
              Year of Study
            </label>
            <div className="grid grid-cols-5 gap-2">
              {YEARS.map((y) => (
                <div key={y.value} className="flex flex-col items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setYearOfStudy(y.value)}
                    className={`w-full py-2.5 rounded-lg text-sm font-semibold border transition-all ${
                      yearOfStudy === y.value
                        ? "bg-blue-600 border-blue-500 text-white"
                        : "bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500"
                    }`}
                  >
                    {y.label}
                  </button>
                  {(y as any).note && (
                    <span className="text-[10px] text-slate-500 leading-none">{(y as any).note}</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Gender */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-3">
              Gender
            </label>
            <div className="grid grid-cols-2 gap-3">
              {GENDERS.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => setGender(g.value)}
                  className={`py-3 rounded-lg text-sm font-semibold border transition-all ${
                    gender === g.value
                      ? g.active
                      : "bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* NRI Status */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Are you an NRI student?
            </label>
            <p className="text-xs text-slate-500 mb-3">
              NRI students are matched only within the NRI pool. Non-NRI students can also contact NRI students.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsNri(true)}
                className={`py-3 rounded-lg text-sm font-semibold border transition-all ${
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
                className={`py-3 rounded-lg text-sm font-semibold border transition-all ${
                  isNri === false
                    ? "bg-blue-600 border-blue-500 text-white"
                    : "bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500"
                }`}
              >
                No, I&apos;m not NRI
              </button>
            </div>
          </div>

          {error && (
            <p className="text-red-400 text-sm bg-red-950 border border-red-900 rounded-lg px-4 py-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !yearOfStudy || !gender || isNri === null}
            className="btn-primary w-full py-3 text-base disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              {loadingTip}
            </span>
          ) : "Continue to Dashboard →"}
          </button>
        </form>
      </div>
    </div>
  );
}
