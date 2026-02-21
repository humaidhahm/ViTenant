"use client";
import { signIn, useSession } from "next-auth/react";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function LoginContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: session, status } = useSession();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [redirectingToSignup, setRedirectingToSignup] = useState(false);

  // If already signed in, go to dashboard
  useEffect(() => {
    if (status === "authenticated") {
      const onboardingComplete = session?.user?.onboardingComplete;
      router.replace(onboardingComplete ? "/dashboard" : "/onboarding");
    }
  }, [status, session, router]);

  // Pre-fill email if redirected back from signup page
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

  if (redirectingToSignup) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="card max-w-md w-full text-center">
          <div className="text-5xl mb-4">👋</div>
          <h1 className="text-2xl font-bold text-white mb-2">New here?</h1>
          <p className="text-slate-400 mb-1">
            No account found for
          </p>
          <p className="text-blue-400 font-mono text-sm mb-4">{email}</p>
          <p className="text-slate-500 text-sm">
            Taking you to sign up…
          </p>
          <div className="mt-4 flex justify-center">
            <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        </div>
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
      // Check if account exists before sending magic link
      const check = await fetch("/api/auth/check-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const { exists } = await check.json();
      if (!exists) {
        setRedirectingToSignup(true);
        setLoading(false);
        setTimeout(() => {
          router.push(`/signup?email=${encodeURIComponent(email)}`);
        }, 1800);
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
          <div className="text-5xl mb-4">📬</div>
          <h1 className="text-2xl font-bold text-white mb-2">Check your inbox</h1>
          <p className="text-slate-400 mb-4">
            We sent a magic sign-in link to{" "}
            <span className="text-blue-400 font-mono">{email}</span>
          </p>
          <p className="text-slate-500 text-sm">
            The link expires in 24 hours. Check your spam folder if you don&apos;t see it.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="card max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Welcome to ViTenant</h1>
          <p className="text-slate-400">Sign in with your VIT student email</p>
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
              Only @vitstudent.ac.in addresses are accepted
            </p>
          </div>

          {error && (
            <div className="bg-red-950 border border-red-800 text-red-300 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? "Sending link…" : "Send Magic Link"}
          </button>
        </form>

        <p className="text-center text-slate-500 text-sm mt-6">
          New here?{" "}
          <Link href="/signup" className="text-blue-400 hover:text-blue-300">
            Create an account
          </Link>
        </p>

        <div className="mt-8 pt-6 border-t border-slate-800">
          <div className="flex items-start gap-3 text-xs text-slate-500">
            <span className="text-lg">🔒</span>
            <p>
              We never store passwords. Authentication is done via a secure one-time
              email link. Your real identity is never shown publicly.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="text-slate-400">Loading…</div></div>}>
      <LoginContent />
    </Suspense>
  );
}
