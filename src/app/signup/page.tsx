"use client";
import { signIn, useSession } from "next-auth/react";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function SignupContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: session, status } = useSession();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  // If already signed in, go to dashboard or onboarding
  useEffect(() => {
    if (status === "authenticated") {
      const onboardingComplete = session?.user?.onboardingComplete;
      router.replace(onboardingComplete ? "/dashboard" : "/onboarding");
    }
  }, [status, session, router]);

  // Pre-fill email if redirected from login page
  const redirectedFromLogin = !!searchParams.get("email");
  useEffect(() => {
    const pre = searchParams.get("email");
    if (pre) setEmail(pre);
  }, [searchParams]);

  if (status === "loading" || status === "authenticated") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-400">Redirecting…</div>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.endsWith("@vitstudent.ac.in")) {
      setError("Only @vitstudent.ac.in email addresses are allowed.");
      return;
    }
    setLoading(true);
    try {
      // If account already exists, redirect to login
      const check = await fetch("/api/auth/check-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const { exists } = await check.json();
      if (exists) {
        router.push(`/login?email=${encodeURIComponent(email)}`);
        return;
      }

      const res = await signIn("email", {
        email,
        redirect: false,
        callbackUrl: `${window.location.origin}/dashboard`,
      });
      if (res?.error) {
        setError("Something went wrong. Please check your email and try again.");
      } else {
        setSent(true);
      }
    } catch {
      setError(
        "Server error — the database or email service may not be configured yet. " +
        "Please fill in DATABASE_URL and email SMTP settings in .env.local then restart."
      );
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="card max-w-md w-full text-center">
          <div className="text-5xl mb-4">🎉</div>
          <h1 className="text-2xl font-bold text-white mb-2">Account created!</h1>
          <p className="text-slate-400 mb-2">
            We sent a magic sign-in link to{" "}
            <span className="text-blue-400 font-mono">{email}</span>
          </p>
          <p className="text-slate-500 text-sm">
            Click the link in your email to verify your account and get your campus alias.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="card max-w-md w-full">
        <div className="text-center mb-8">
          <div className="text-4xl mb-3">🏠</div>
          <h1 className="text-3xl font-bold text-white mb-2">Join ViTenant</h1>
          <p className="text-slate-400">Find roommates at VIT anonymously</p>
        </div>

        {/* New-user notice when redirected from login */}
        {redirectedFromLogin && (
          <div className="bg-amber-950/50 border border-amber-700 rounded-lg px-4 py-3 mb-5 flex items-start gap-3">
            <span className="text-amber-400 text-lg mt-0.5">👋</span>
            <div>
              <p className="text-amber-300 text-sm font-medium">Looks like you&apos;re new here!</p>
              <p className="text-amber-400/80 text-xs mt-0.5">
                No account found for <span className="font-mono text-amber-300">{email}</span>. Create one below — it only takes a second.
              </p>
            </div>
          </div>
        )}

        {/* What you get */}
        <div className="bg-blue-950/40 border border-blue-900 rounded-lg p-4 mb-6 space-y-2">
          {["Auto-generated campus alias (e.g. VIT_Falcon_27)", "Post & browse room listings", "Anonymous chat with potential roommates", "Full privacy – no real name shown"].map(
            (item) => (
              <div key={item} className="flex items-center gap-2 text-sm text-blue-200">
                <span className="text-blue-400">✓</span>
                {item}
              </div>
            )
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="label">VIT Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="yourname@vitstudent.ac.in"
              className="input"
              required
              autoFocus
            />
            <p className="text-xs text-slate-500 mt-1.5">
              Restricted to @vitstudent.ac.in only
            </p>
          </div>

          {error && (
            <div className="bg-red-950 border border-red-800 text-red-300 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? "Sending…" : "Create Account"}
          </button>
        </form>

        <p className="text-center text-slate-500 text-sm mt-6">
          Already have an account?{" "}
          <Link href="/login" className="text-blue-400 hover:text-blue-300">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="text-slate-400">Loading…</div></div>}>
      <SignupContent />
    </Suspense>
  );
}
