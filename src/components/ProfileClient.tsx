"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Pencil, Check, Lock } from "lucide-react";

// Locked until 2027 hostel counselling ranks come out — flip to false to unlock.
const RANK_LOCKED: boolean = true;

export interface UserProfile {
  alias: string;
  gender: string | null;
  yearOfStudy: number | null;
  branch: string | null;
  isNri: boolean;
  bio: string | null;
  cgpa: number | null;
  counsellingRank: number | null;
  aliasRegenCount: number;
}

interface ProfileClientProps {
  initialProfile: UserProfile;
  userEmail: string;
}

export function ProfileClient({ initialProfile, userEmail }: ProfileClientProps) {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile>(initialProfile);
  const [form, setForm] = useState({
    gender: initialProfile.gender ?? "",
    yearOfStudy: initialProfile.yearOfStudy != null ? String(initialProfile.yearOfStudy) : "",
    branch: initialProfile.branch ?? "",
    isNri: initialProfile.isNri ?? false,
    bio: initialProfile.bio ?? "",
    cgpa: initialProfile.cgpa != null ? String(initialProfile.cgpa) : "",
    counsellingRank: initialProfile.counsellingRank != null ? String(initialProfile.counsellingRank) : "",
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [editingAlias, setEditingAlias] = useState(false);
  const [aliasInput, setAliasInput] = useState(initialProfile.alias);
  const [aliasSaving, setAliasSaving] = useState(false);
  const [aliasError, setAliasError] = useState("");
  const [aliasSaved, setAliasSaved] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveError("");
    const payload: Record<string, unknown> = {
      gender: form.gender,
      yearOfStudy: form.yearOfStudy,
      branch: form.branch,
      isNri: form.isNri,
      bio: form.bio,
      cgpa: form.cgpa !== "" ? Number(form.cgpa) : null,
    };
    if (!RANK_LOCKED) {
      payload.counsellingRank =
        form.counsellingRank !== "" ? Number(form.counsellingRank) : null;
    }
    const res = await fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaving(false);

    if (res.ok) {
      const data = await res.json();
      setProfile((prev) => ({
        ...prev,
        gender: data.gender ?? null,
        yearOfStudy: data.yearOfStudy ?? null,
        branch: data.branch ?? null,
        isNri: data.isNri ?? prev.isNri,
        bio: data.bio ?? null,
        cgpa: data.cgpa ?? null,
        counsellingRank: data.counsellingRank !== undefined ? data.counsellingRank : prev.counsellingRank,
      }));
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      router.refresh();
    } else {
      try {
        const data = await res.json();
        setSaveError(data.error ?? "Could not save changes.");
      } catch {
        setSaveError("Could not save changes.");
      }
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
      setProfile((prev) => ({ ...prev, alias: data.alias }));
      setAliasInput(data.alias);
      setEditingAlias(false);
      setAliasSaved(true);
      setTimeout(() => setAliasSaved(false), 3000);
      router.refresh();
    } else {
      const data = await res.json();
      setAliasError(data.error ?? "Could not update username.");
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 pt-10">
      <h1 className="text-3xl font-bold text-white mb-2">Profile</h1>
      <p className="text-slate-400 text-sm mb-8">Manage your anonymous profile</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        <div>
          <div className="card mb-6">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-xs text-slate-500 mb-1">Your Username</p>
                <p
                  className="text-2xl font-bold text-blue-400"
                  style={{ fontFamily: "var(--font-space-grotesk)" }}
                >
                  {profile.alias}
                </p>
                <p className="text-xs text-slate-500 mt-1">This is your public identity on ViTenant 2.0</p>
              </div>
              {!editingAlias && (
                <button
                  onClick={() => {
                    setAliasInput(profile.alias);
                    setEditingAlias(true);
                    setAliasError("");
                  }}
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
                    placeholder="Enter a username..."
                    className="input"
                    maxLength={25}
                    autoFocus
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    3-25 characters, letters / numbers / underscores only.
                  </p>
                  {aliasError && <p className="text-xs text-red-400 mt-1">{aliasError}</p>}
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={aliasSaving || aliasInput.trim().length < 3}
                    className="btn-primary text-sm px-5 py-2"
                  >
                    {aliasSaving ? "Saving..." : "Save Username"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAlias(false);
                      setAliasError("");
                    }}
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
          </div>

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
                <option value="">Select...</option>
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
                placeholder="A brief intro about your living preferences..."
                className="input min-h-[80px] resize-none"
                maxLength={300}
              />
              <p className="text-xs text-slate-500 mt-1 text-right">{form.bio.length}/300</p>
            </div>

            <div>
              <label className="label">CGPA <span className="text-slate-500 font-normal">(optional)</span></label>
              <input
                type="number"
                min="0"
                max="10"
                step="0.01"
                value={form.cgpa}
                onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
                placeholder="e.g. 8.75 (0 - 10)"
                className="input"
              />
              <p className="text-xs text-slate-500 mt-1">
                Shown as a flair on listings only if no counselling rank is set.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="label mb-0">2026 Counselling Rank</label>
                {RANK_LOCKED && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">
                    <Lock className="w-3 h-3" /> Locked
                  </span>
                )}
              </div>
              <input
                type="number"
                min="1"
                max="7500"
                step="1"
                value={form.counsellingRank}
                disabled={RANK_LOCKED}
                readOnly={RANK_LOCKED}
                onChange={(e) => {
                  if (!RANK_LOCKED) setForm({ ...form, counsellingRank: e.target.value });
                }}
                placeholder={RANK_LOCKED ? "Not set" : "e.g. 342 (max 7500)"}
                className={`input ${RANK_LOCKED ? "opacity-60 cursor-not-allowed" : ""}`}
              />
              <p className="text-xs text-slate-500 mt-1">
                {RANK_LOCKED
                  ? "Temporarily locked until 2027 hostel counselling ranks are released."
                  : "Required. Must be 7500 or below. Shown as a flair on your listings in the browse page."}
              </p>
            </div>

            <div className="flex items-center gap-4">
              <button type="submit" disabled={saving} className="btn-primary px-8 py-2.5">
                {saving ? "Saving..." : "Save Changes"}
              </button>
              {saved && (
                <p className="text-green-400 text-sm flex items-center gap-1">
                  <Check className="w-4 h-4" /> Saved!
                </p>
              )}
              {saveError && (
                <p className="text-red-400 text-sm">{saveError}</p>
              )}
            </div>
          </form>
        </div>

        <div className="space-y-6">
          <div className="card">
            <h3 className="font-semibold text-white mb-2">Account</h3>
            <p className="text-sm text-slate-400">
              Signed in as <span className="font-mono text-blue-300">{userEmail}</span>
            </p>
          </div>

          <DangerZone />
        </div>
      </div>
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
    <div className="card border-transparent">
      <h3 className="font-semibold text-red-400 mb-1">Danger Zone</h3>
      <p className="text-sm text-slate-400 mb-4">
        Permanently delete your account, all your listings, requests, and chat history. This cannot be undone.
      </p>
      {!confirming ? (
        <button onClick={() => setConfirming(true)} className="btn-danger text-sm px-5 py-2">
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
              onClick={() => {
                setConfirming(false);
                setInput("");
              }}
              className="btn-secondary flex-1 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={input !== "DELETE" || loading}
              className="btn-danger flex-1 py-2 text-sm"
            >
              {loading ? "Deleting..." : "Confirm Delete"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}