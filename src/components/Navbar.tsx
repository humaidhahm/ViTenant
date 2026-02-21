"use client";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useState } from "react";
import { Bug } from "lucide-react";

export function Navbar() {
  const { data: session, status } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <span className="text-2xl font-black">
            <span className="text-blue-500">Vi</span><span className="text-white">Tenant</span>
          </span>
          <span className="hidden sm:inline ml-1 text-xs text-slate-500 font-medium bg-slate-800 px-2 py-0.5 rounded-full">
            VIT Only
          </span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-6">
          {status === "authenticated" ? (
            <>
              <Link href="/listings" className="text-slate-300 hover:text-white transition-colors">
                Browse
              </Link>
              <Link href="/listings/create" className="text-slate-300 hover:text-white transition-colors">
                Post Room
              </Link>
              <Link href="/requests" className="text-slate-300 hover:text-white transition-colors">
                Requests
              </Link>
              <Link href="/chat" className="text-slate-300 hover:text-white transition-colors">
                Chat
              </Link>
              <Link href="/feedback" className="text-slate-400 hover:text-red-400 transition-colors text-sm flex items-center gap-1.5">
                <Bug className="w-3.5 h-3.5" /> Report Bug
              </Link>
              <div className="flex items-center gap-3 pl-3 border-l border-slate-700">
                <div className="flex flex-col items-end">
                  <span className="text-sm text-blue-400 font-mono">
                    {(session?.user as any)?.alias ?? session?.user?.email}
                  </span>
                  <Link
                    href="/settings/privacy"
                    className="text-xs text-slate-500 hover:text-slate-300 leading-none mt-0.5 transition-colors"
                  >
                    Edit profile →
                  </Link>
                </div>
                <button
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="text-sm text-red-500 hover:text-red-400 transition-colors"
                >
                  Sign out
                </button>
              </div>
            </>
          ) : (
            <>
              <Link href="/listings" className="text-slate-300 hover:text-white transition-colors">
                Browse
              </Link>
              <Link href="/signup" className="text-sm text-slate-300 border border-slate-600 hover:border-slate-400 hover:text-white transition-colors px-4 py-2 rounded-lg">
                Sign up
              </Link>
              <Link href="/login" className="btn-primary text-sm">
                Sign in
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          className="md:hidden p-2 text-slate-400 hover:text-white"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {menuOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-900 px-4 py-4 space-y-3">
          {status === "authenticated" ? (
            <>
              <p className="text-blue-400 font-mono text-sm">
                {(session?.user as any)?.alias}
              </p>
              <Link href="/listings" className="block text-slate-300" onClick={() => setMenuOpen(false)}>Browse</Link>
              <Link href="/listings/create" className="block text-slate-300" onClick={() => setMenuOpen(false)}>Post Room</Link>
              <Link href="/requests" className="block text-slate-300" onClick={() => setMenuOpen(false)}>Requests</Link>
              <Link href="/chat" className="block text-slate-300" onClick={() => setMenuOpen(false)}>Chat</Link>
              <Link href="/settings/privacy" className="block text-slate-300" onClick={() => setMenuOpen(false)}>Settings</Link>
              <Link href="/feedback" className="flex items-center gap-1.5 text-red-400 hover:text-red-300" onClick={() => setMenuOpen(false)}><Bug className="w-4 h-4" /> Report a Bug</Link>
              <button onClick={() => signOut({ callbackUrl: "/" })} className="text-red-400 text-sm">
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/listings" className="block text-slate-300" onClick={() => setMenuOpen(false)}>Browse</Link>
              <Link href="/signup" className="block text-center border border-slate-600 text-slate-300 text-sm py-2 rounded-lg" onClick={() => setMenuOpen(false)}>Sign up</Link>
              <Link href="/login" className="block btn-primary text-sm text-center" onClick={() => setMenuOpen(false)}>Sign in</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
