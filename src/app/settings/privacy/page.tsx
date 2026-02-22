"use client";
import { useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Pencil, Check } from "lucide-react";

interface UserProfile {
  alias: string;
  gender: string | null;
  yearOfStudy: number | null;
  branch: string | null;
  isNri: boolean;
  bio: string | null;
  cgpa: number | null;
  aliasRegenCount: number;
}

export default function PrivacySettingsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [form, setForm] = useState({
    gender: "",
    yearOfStudy: "",
    branch: "",
    isNri: false,
    bio: "",
    cgpa: "",
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [regenLoading, setRegenLoading] = useState(false);
  const [editingAlias, setEditingAlias] = useState(false);
  const [aliasInput, setAliasInput] = useState("");
  const [aliasSaving, setAliasSaving] = useState(false);
  const [aliasError, setAliasError] = useState("");
  const [aliasSaved, setAliasSaved] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    if (status === "authenticated") {
      fetch("/api/user/profile")
        .then((r) => r.json())
        .then((data) => {
          setProfile(data);
          setForm({
            gender: data.gender ?? "",
            yearOfStudy: data.yearOfStudy ?? "",
            branch: data.branch ?? "",
            isNri: data.isNri ?? false,
            bio: data.bio ?? "",
            cgpa: data.cgpa != null ? String(data.cgpa) : "",
          });
        });
    }
  }, [status, router]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        cgpa: form.cgpa !== "" ? Number(form.cgpa) : null,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  }

  async function regenAlias() {
    if (!confirm("Regenerate your alias? You can only do this once.")) return;
    setRegenLoading(true);
    const res = await fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ regenAlias: true }),
    });
    setRegenLoading(false);
    if (res.ok) {
      const data = await res.json();
      setProfile((prev) => prev ? { ...prev, alias: data.alias, aliasRegenCount: 1 } : prev);
      router.refresh();
    } else {
      const data = await res.json();
      alert(data.error ?? "Cannot regenerate alias.");
    }
  }

  async function saveCustomAlias(e: React.FormEvent) {
    e.preventDefault();
    setAliasError("");
    setAliasSaving(true);
    const res = await fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customAlias: aliasInput }),
    });
    setAliasSaving(false);
    if (res.ok) {
      const data = await res.json();
      setProfile((prev) => prev ? { ...prev, alias: data.alias } : prev);
      setEditingAlias(false);
      setAliasSaved(true);
      setTimeout(() => setAliasSaved(false), 3000);
      router.refresh();
    } else {
      const data = await res.json();
      setAliasError(data.error ?? "Could not update username.");
    }
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-400">Loading…</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-white mb-2">Privacy & Settings</h1>
      <p className="text-slate-400 text-sm mb-8">Manage your anonymous profile</p>

      {/* Alias card */}
      <div className="card mb-6">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-xs text-slate-500 mb-1">Your Username</p>
            <p className="text-2xl font-mono font-bold text-blue-400">{profile.alias}</p>
            <p className="text-xs text-slate-500 mt-1">This is your public identity on ViTenant</p>
          </div>
          {!editingAlias && (
            <button
              onClick={() => { setAliasInput(profile.alias); setEditingAlias(true); setAliasError(""); }}
              className="btn-secondary text-sm px-4 py-2 flex items-center gap-1.5"
            >
              <Pencil className="w-3.5 h-3.5" /> Edit
            </button>
          )}
        </div>

        {editingAlias && (
          <form onSubmit={saveCustomAlias} className="mt-3 space-y-3">
            <div>
              <input
                value={aliasInput}
                onChange={(e) => setAliasInput(e.target.value)}
                placeholder="Enter a username…"
                className="input"
                maxLength={25}
                autoFocus
              />
              <p className="text-xs text-slate-500 mt-1">
                3–25 characters, letters / numbers / underscores only.
              </p>
              {aliasError && <p className="text-xs text-red-400 mt-1">{aliasError}</p>}
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={aliasSaving || aliasInput.trim().length < 3}
                className="btn-primary text-sm px-5 py-2"
              >
                {aliasSaving ? "Saving…" : "Save Username"}
              </button>
              <button
                type="button"
                onClick={() => { setEditingAlias(false); setAliasError(""); }}
                className="btn-secondary text-sm px-4 py-2"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {aliasSaved && !editingAlias && (
          <p className="text-green-400 text-xs mt-2 flex items-center gap-1">
            <Check className="w-3.5 h-3.5" /> Username updated!
          </p>
        )}

        {/* Keep regen as a secondary option */}
        <div className="mt-4 pt-4 border-t border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Random alias</p>
            <p className="text-xs text-slate-600">
              {profile.aliasRegenCount >= 1 ? "One-time randomise already used" : "Randomise to a new campus alias (once only)"}
            </p>
          </div>
          <button
            onClick={regenAlias}
            disabled={regenLoading || profile.aliasRegenCount >= 1}
            className={`btn-secondary text-sm px-4 py-2 ${
              profile.aliasRegenCount >= 1 ? "opacity-40 cursor-not-allowed" : ""
            }`}
          >
            {regenLoading ? "…" : profile.aliasRegenCount >= 1 ? "Used" : "Randomise"}
          </button>
        </div>
      </div>

      {/* Profile form */}
      <form onSubmit={handleSave} className="card space-y-5">
        <h2 className="font-semibold text-white">Profile Details</h2>
        <p className="text-xs text-slate-500 -mt-3">
          This info is private and used only for better matching suggestions.
        </p>

        <div>
          <label className="label">Gender</label>
          <select
            value={form.gender}
            onChange={(e) => setForm({ ...form, gender: e.target.value })}
            className="input"
          >
            <option value="">Select…</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
        </div>

        <div>
          <label className="label">Year of Study</label>
          <select
            value={form.yearOfStudy}
            onChange={(e) => setForm({ ...form, yearOfStudy: e.target.value })}
            className="input"
          >
            <option value="">Select year</option>
            <option value="1">1st Year</option>
            <option value="2">2nd Year</option>
            <option value="3">3rd Year</option>
            <option value="4">4th Year</option>
            <option value="5">5th Year</option>
          </select>
        </div>

        <div>
          <label className="label">Branch / Programme</label>
          <input
            value={form.branch}
            onChange={(e) => setForm({ ...form, branch: e.target.value })}
            placeholder="e.g. CSE, ECE, Mechanical"
            className="input"
            maxLength={80}
          />
        </div>

        <div className="flex items-center gap-3">
          <input
            id="isNri"
            type="checkbox"
            checked={form.isNri}
            onChange={(e) => setForm({ ...form, isNri: e.target.checked })}
            className="w-4 h-4 accent-blue-500"
          />
          <label htmlFor="isNri" className="text-sm text-slate-300 cursor-pointer">
            NRI Student
          </label>
        </div>

        <div>
          <label className="label">Bio (optional)</label>
          <textarea
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            placeholder="A brief intro about your living preferences…"
            className="input min-h-[80px] resize-none"
            maxLength={500}
          />
        </div>

        <div>
          <label className="label">CGPA (optional)</label>
          <input
            type="number"
            min="0"
            max="10"
            step="0.01"
            value={form.cgpa}
            onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
            placeholder="e.g. 8.75  (0 – 10)"
            className="input"
          />
          <p className="text-xs text-slate-500 mt-1">
            Shown as a flair on your listings in the browse page.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <button type="submit" disabled={saving} className="btn-primary px-8 py-2.5">
            {saving ? "Saving…" : "Save Changes"}
          </button>
          {saved && (
            <p className="text-green-400 text-sm flex items-center gap-1">
              <Check className="w-4 h-4" /> Saved!
            </p>
          )}
        </div>
      </form>

      {/* Privacy info */}
      <div className="mt-6 card">
        <h3 className="font-semibold text-white mb-3">Privacy Guarantees</h3>
        <ul className="space-y-2 text-sm text-slate-400">
          {[
            "Your real email is never shown publicly",
            "No profile photos are stored or displayed",
            "Financial information is never discussed on ViTenant",
            "Your alias is the only public identifier",
            "All chats are anonymous by default",
          ].map((item) => (
            <li key={item} className="flex items-start gap-2">
              <Check className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
              {item}
            </li>
          ))}
        </ul>
      </div>

      {/* Account info */}
      <div className="mt-6 card">
        <h3 className="font-semibold text-white mb-2">Account</h3>
        <p className="text-sm text-slate-400">
          Signed in as{" "}
          <span className="font-mono text-blue-300">{session?.user?.email}</span>
        </p>
      </div>

      {/* Danger zone */}
      <DangerZone />
    </div>
  );
}

function DangerZone() {
  const [confirming, setConfirming] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (input !== "DELETE") return;
    setLoading(true);
    const res = await fetch("/api/user/delete", { method: "DELETE" });
    if (res.ok) {
      await signOut({ callbackUrl: "/" });
    } else {
      alert("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="mt-6 card border-red-900/50">
      <h3 className="font-semibold text-red-400 mb-1">Danger Zone</h3>
      <p className="text-sm text-slate-400 mb-4">
        Permanently delete your account, all your listings, requests, and chat history. This cannot be undone.
      </p>
      {!confirming ? (
        <button
          onClick={() => setConfirming(true)}
          className="btn-danger text-sm px-5 py-2"
        >
          Delete My Account
        </button>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-red-300">
            Type <span className="font-mono font-bold">DELETE</span> to confirm:
          </p>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="DELETE"
            className="input font-mono"
            autoFocus
          />
          <div className="flex gap-3">
            <button
              onClick={() => { setConfirming(false); setInput(""); }}
              className="btn-secondary flex-1 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={input !== "DELETE" || loading}
              className="btn-danger flex-1 py-2 text-sm"
            >
              {loading ? "Deleting…" : "Confirm Delete"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
