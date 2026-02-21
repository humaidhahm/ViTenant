"use client";
import { signIn, useSession } from "next-auth/react";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

type Method = "magic" | "otp";
type OtpStep = "email" | "code";

function LoginContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: session, status } = useSession();

  // shared
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [method, setMethod] = useState<Method>("magic");

  // magic link
  const [magicLoading, setMagicLoading] = useState(false);
  const [magicSent, setMagicSent] = useState(false);
  const [redirectingToSignup, setRedirectingToSignup] = useState(false);

  // otp
  const [otpStep, setOtpStep] = useState<OtpStep>("email");
  const [otpCode, setOtpCode] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);

  useEffect(() => {
    if (status === "authenticated") {
      const onboardingComplete = (session?.user as any)?.onboardingComplete;
      router.replace(onboardingComplete ? "/dashboard" : "/onboarding");
    }
  }, [status, session, router]);

  useEffect(() => {
    const pre = searchParams.get("email");
    if (pre) setEmail(pre);
  }, [searchParams]);

  useEffect(() => {
    setError("");
    setOtpStep("email");
    setOtpCode("");
  }, [method]);

  if (status === "loading" || status === "authenticated") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-7 h-7 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">Finding your account…</p>
        </div>
      </div>
    );
  }

  if (redirectingToSignup) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="card max-w-md w-full text-center">
          <div className="text-5xl mb-4">👋</div>
          <h1 className="text-2xl font-bold text-white mb-2">New here?</h1>
          <p className="text-slate-400 mb-1">No account found for</p>
          <p className="text-blue-400 font-mono text-sm mb-4">{email}</p>
          <p className="text-slate-500 text-sm">Taking you to sign up…</p>
          <div className="mt-4 flex justify-center">
            <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        </div>
      </div>
    );
  }

  if (magicSent) {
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

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.endsWith("@vitstudent.ac.in")) {
      setError("Only @vitstudent.ac.in email addresses are allowed.");
      return;
    }
    setMagicLoading(true);
    try {
      const check = await fetch("/api/auth/check-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const { exists } = await check.json();
      if (!exists) {
        setRedirectingToSignup(true);
        setMagicLoading(false);
        setTimeout(() => router.push(`/signup?email=${encodeURIComponent(email)}`), 1800);
        return;
      }
      const res = await signIn("email", {
        email,
        redirect: false,
        callbackUrl: `${window.location.origin}/dashboard`,
      });
      if (res?.error) setError("Something went wrong. Please try again.");
      else setMagicSent(true);
    } catch {
      setError("Server error — please try again later.");
    } finally {
      setMagicLoading(false);
    }
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.endsWith("@vitstudent.ac.in")) {
      setError("Only @vitstudent.ac.in email addresses are allowed.");
      return;
    }
    setOtpSending(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose: "login" }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "no_account") {
          setRedirectingToSignup(true);
          setTimeout(() => router.push(`/signup?email=${encodeURIComponent(email)}`), 1800);
          return;
        }
        setError(data.error ?? "Failed to send code. Try again.");
        return;
      }
      setOtpStep("code");
    } catch {
      setError("Server error — please try again later.");
    } finally {
      setOtpSending(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (otpCode.length !== 6) {
      setError("Please enter the 6-digit code from your email.");
      return;
    }
    setOtpVerifying(true);
    try {
      const res = await signIn("otp", {
        email,
        otp: otpCode,
        redirect: false,
        callbackUrl: `${window.location.origin}/dashboard`,
      });
      if (res?.error) setError("Invalid or expired code. Please try again.");
      // success → session change triggers the useEffect redirect
    } catch {
      setError("Server error — please try again later.");
    } finally {
      setOtpVerifying(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="card max-w-md w-full">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-white mb-2">Welcome to ViTenant</h1>
          <p className="text-slate-400">Sign in with your VIT student email</p>
        </div>

        {/* Method switcher */}
        <div className="flex gap-2 mb-5 bg-slate-800 rounded-xl p-1">
          <button
            type="button"
            onClick={() => setMethod("magic")}
            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${
              method === "magic"
                ? "bg-slate-700 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            ✨ Magic Link
          </button>
          <button
            type="button"
            onClick={() => setMethod("otp")}
            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${
              method === "otp"
                ? "bg-slate-700 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            🔢 Email OTP
          </button>
        </div>

        {/* Method description */}
        <div className="bg-slate-800/60 rounded-lg px-4 py-3 mb-5 text-xs text-slate-400 leading-relaxed">
          {method === "magic" ? (
            <>
              <span className="text-slate-300 font-medium">Magic Link — </span>
              we email you a one-click sign-in link. No password needed — just click it and you&apos;re in instantly.
            </>
          ) : (
            <>
              <span className="text-slate-300 font-medium">Email OTP — </span>
              we email you a 6-digit code valid for 10 minutes. Enter it here to verify your identity.
            </>
          )}
        </div>

        {/* Magic Link form */}
        {method === "magic" && (
          <form onSubmit={handleMagicLink} className="space-y-5">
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
            <button type="submit" disabled={magicLoading} className="btn-primary w-full py-3">
              {magicLoading ? "Sending link…" : "Send Magic Link"}
            </button>
          </form>
        )}

        {/* OTP form */}
        {method === "otp" && (
          <>
            {otpStep === "email" && (
              <form onSubmit={handleSendOtp} className="space-y-5">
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
                <button type="submit" disabled={otpSending} className="btn-primary w-full py-3">
                  {otpSending ? "Sending code…" : "Send 6-Digit Code"}
                </button>
              </form>
            )}

            {otpStep === "code" && (
              <form onSubmit={handleVerifyOtp} className="space-y-5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="label mb-0">Verification Code</label>
                    <button
                      type="button"
                      onClick={() => { setOtpStep("email"); setOtpCode(""); setError(""); }}
                      className="text-xs text-slate-500 hover:text-slate-300"
                    >
                      ← Change email
                    </button>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="123456"
                    className="input text-center text-2xl tracking-[0.5em] font-mono"
                    required
                    autoFocus
                  />
                  <p className="text-xs text-slate-500 mt-1.5">
                    Check your inbox at <span className="text-slate-300">{email}</span> · expires in 10 min
                  </p>
                </div>
                {error && (
                  <div className="bg-red-950 border border-red-800 text-red-300 px-4 py-3 rounded-lg text-sm">
                    {error}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={otpVerifying || otpCode.length !== 6}
                  className="btn-primary w-full py-3"
                >
                  {otpVerifying ? "Verifying…" : "Verify & Sign In"}
                </button>
                <button
                  type="button"
                  onClick={() => { setOtpStep("email"); setOtpCode(""); setError(""); }}
                  className="w-full text-sm text-slate-500 hover:text-slate-300 text-center"
                >
                  Didn&apos;t receive it? Resend code
                </button>
              </form>
            )}
          </>
        )}

        <p className="text-center text-slate-500 text-sm mt-6">
          New here?{" "}
          <Link href="/signup" className="text-blue-400 hover:text-blue-300">
            Create an account
          </Link>
        </p>

        <div className="mt-6 pt-5 border-t border-slate-800">
          <div className="flex items-start gap-3 text-xs text-slate-500">
            <span className="text-base">🔒</span>
            <p>We never store passwords. Your real identity is never shown publicly.</p>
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