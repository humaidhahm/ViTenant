"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";

interface Props {
  listingId: string;
  receiverId: string;
}

export function JoinRequestForm({ listingId, receiverId }: Props) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId, receiverId, message }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Failed to send request.");
      return;
    }
    setSent(true);
    router.refresh();
  }

  if (sent) {
    return (
      <div className="text-center py-2">
        <p className="text-green-400 font-medium flex items-center justify-center gap-1.5">
          <Check className="w-4 h-4" /> Request sent!
        </p>
        <p className="text-slate-500 text-xs mt-1">The owner will review your request.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <h3 className="font-semibold text-white text-sm">Request to Join</h3>
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Introduce yourself briefly (anonymously) — your year, preferences, schedule, etc."
        className="input min-h-[130px] resize-y text-sm"
        required
        maxLength={500}
      />
      {error && (
        <p className="text-red-400 text-xs">{error}</p>
      )}
      <button type="submit" disabled={loading} className="btn-primary w-full py-2 text-sm">
        {loading ? "Sending…" : "Send Request"}
      </button>
      <p className="text-xs text-slate-500 text-center">
        Max 5 requests per day
      </p>
    </form>
  );
}
