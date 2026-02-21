"use client";
import { signIn, useSession } from "next-auth/react";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function LoginContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Map NextAuth error codes to human-readable messages
  useEffect(() => {
    const err = searchParams.get("error");
    if (err === "AccessDenied") {
      setError("Only @vitstudent.ac.in Google accounts are allowed. Please sign in with your VIT email.");
    } else if (err === "OAuthCreateAccount") {
      setError("We couldn't create your account. Please try signing in again. If this keeps happening, contact support.");
    } else if (err) {
      setError("Sign-in failed. Please try again.");
    }
  }, [searchParams]);

  useEffect(() => {
    if (status === "authenticated") {
      const onboardingComplete = (session?.user as any)?.onboardingComplete;
      router.replace(onboardingComplete ? "/dashboard" : "/onboarding");
    }
  }, [status, session, router]);

  if (status === "loading" || status === "authenticated") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-7 h-7 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  async function handleGoogle() {
    setLoading(true);
    setError("");
    try {
      await signIn("google", { callbackUrl: "/dashboard" });
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="card max-w-md w-full text-center">
        <div className="text-5xl mb-4"></div>
        <h1 className="text-3xl font-bold text-white mb-2">Welcome to ViTenant</h1>
        <p className="text-slate-400 mb-8">VIT&apos;s anonymous roommate finder</p>

        {error && (
          <div className="bg-red-950 border border-red-800 text-red-300 px-4 py-3 rounded-lg text-sm mb-5">
            {error}
          </div>
        )}

        <button
          onClick={handleGoogle}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 bg-white hover:bg-gray-100 text-gray-900 font-semibold py-3 px-4 rounded-xl transition-colors disabled:opacity-60"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
          ) : (
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
          )}
          {loading ? "Redirecting" : "Continue with Google"}
        </button>

        <p className="text-xs text-slate-500 mt-5">
          Only <span className="text-slate-400">@vitstudent.ac.in</span> accounts are accepted.
          Non-VIT accounts will be rejected after sign-in.
        </p>

        <div className="mt-6 pt-5 border-t border-slate-800 flex items-start gap-3 text-xs text-slate-500 text-left">
          <span className="text-base"></span>
          <p>Your real identity is never shown publicly. You&apos;re assigned a random alias.</p>
        </div>
      </div>
    </div>
  );
}

// Suspense wrapper required because LoginContent uses useSearchParams()
export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-7 h-7 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}
