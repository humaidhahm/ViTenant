"use client";
import { useState } from "react";
import Link from "next/link";
import { Bug, Lightbulb, MessageCircle, CheckCircle2 } from "lucide-react";
import GradualBlur from "@/components/GradualBlur";

const TYPES = [
  { value: "Bug", label: "Bug Report", icon: <Bug className="w-5 h-5" />, desc: "Something is broken or not working" },
  { value: "Suggestion", label: "Suggestion", icon: <Lightbulb className="w-5 h-5" />, desc: "An idea to improve the app" },
  { value: "Other", label: "Other", icon: <MessageCircle className="w-5 h-5" />, desc: "General feedback or questions" },
];

export default function FeedbackPage() {
  const [type, setType] = useState("Bug");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    const res = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, title, description }),
    });

    setSubmitting(false);

    if (res.ok) {
      setDone(true);
    } else {
      const data = await res.json();
      setError(data.error ?? "Something went wrong. Please try again.");
    }
  }

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <CheckCircle2 className="w-16 h-16 text-green-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Thanks for the feedback!</h1>
          <p className="text-slate-400 mb-8">
            We&apos;ve received your report and will look into it.
          </p>
          <Link href="/" className="btn-primary px-8 py-3">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-12">
      <div className="mb-8">
        <Link href="/" className="text-slate-500 hover:text-slate-300 text-sm">
          &larr; Back
        </Link>
        <h1 className="text-3xl font-bold text-white mt-4 mb-1">Report a Bug / Feedback</h1>
        <p className="text-slate-400 text-sm">
          Found something broken? Have an idea? Let us know — we read every submission.
        </p>
      </div>

      <div className="relative overflow-hidden rounded-2xl">
        <GradualBlur
          position="top"
          strength={2}
          height="5rem"
          divCount={5}
          curve="ease-out"
          animated="scroll"
        />
      <form onSubmit={handleSubmit} className="card space-y-6">
        {/* Type selector */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-3">Type</label>
          <div className="grid grid-cols-3 gap-2">
            {TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setType(t.value)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  type === t.value
                    ? "border-blue-500 bg-blue-950/50 text-white"
                    : "border-slate-700 bg-slate-800/40 text-slate-400 hover:border-slate-600"
                }`}
              >
                <div className="mb-0.5">{t.icon}</div>
                <div className="text-xs font-medium">{t.label}</div>
                <div className="text-xs text-slate-500 mt-0.5 leading-tight">{t.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Title */}
        <div>
          <label className="label">Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              type === "Bug"
                ? "e.g. Can't post a room after onboarding"
                : type === "Suggestion"
                ? "e.g. Add filter by hostel block"
                : "e.g. How do I delete my account?"
            }
            className="input"
            maxLength={100}
            required
          />
        </div>

        {/* Description */}
        <div>
          <label className="label">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              type === "Bug"
                ? "Steps to reproduce, what you expected vs what happened"
                : "Tell us more"
            }
            className="input min-h-[140px] resize-none"
            maxLength={2000}
            required
          />
          <p className="text-xs text-slate-600 mt-1">{description.length}/2000</p>
        </div>

        {error && (
          <p className="text-sm text-red-400 bg-red-950/30 border border-red-800 rounded-lg px-4 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting || !title.trim() || !description.trim()}
          className="btn-primary w-full py-3"
        >
          {submitting ? "Sending" : "Submit Feedback"}
        </button>
      </form>
      </div>
    </div>
  );
}