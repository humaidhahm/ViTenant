"use client";
import { signIn, useSession } from "next-auth/react";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

type Method = "magic" | "otp";
type OtpStep = "email" | "code";

function SignupContent() {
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

  // otp
  const [otpStep, setOtpStep] = useState<OtpStep>("email");
  const [otpCode, setOtpCode] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);

  // banner: shown when redirected here from login page
  const redirectedFromLogin = !!searchParams.get("email");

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
          <p className="text-slate-400 text-sm">Setting up your space…</p>
        </div>
      </div>
    );
  }

  if (magicSent) {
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
      if (exists) {
        router.push(`/login?email=${encodeURIComponent(email)}`);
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
        body: JSON.stringify({ email, purpose: "signup" }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "already_exists") {
          router.push(`/login?email=${encodeURIComponent(email)}`);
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
        callbackUrl: `${window.location.origin}/onboarding`,
      });
      if (res?.error) setError("Invalid or expired code. Please try again.");
      // success → useEffect handles redirect via session change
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

        {/* What you get */}
        <div className="bg-blue-950/40 border border-blue-900 rounded-lg p-4 mb-6 space-y-2">
          {[
            "Auto-generated campus alias (e.g. VIT_Falcon_27)",
            "Post & browse room listings",
            "Anonymous chat with potential roommates",
            "Full privacy – no real name shown",
          ].map((item) => (
            <div key={item} className="flex items-center gap-2 text-sm text-blue-200">
              <span className="text-blue-400">✓</span>
              {item}
            </div>
          ))}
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
                Restricted to @vitstudent.ac.in only
              </p>
            </div>
            {error && (
              <div className="bg-red-950 border border-red-800 text-red-300 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}
            <button type="submit" disabled={magicLoading} className="btn-primary w-full py-3">
              {magicLoading ? "Sending…" : "Create Account"}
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
                    Restricted to @vitstudent.ac.in only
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
                  {otpVerifying ? "Verifying…" : "Verify & Create Account"}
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