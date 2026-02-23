"use client";
import Link from "next/link";
import Image from "next/image";
import { useSession, signOut } from "next-auth/react";
import { useState } from "react";
import { Bug, LogOut } from "lucide-react";
import { NotificationBell } from "@/components/NotificationBell";

export function Navbar() {
  const { data: session, status } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5">
          <Image src="/logo.png" alt="ViTenant" width={36} height={36} className="rounded-lg" />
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
              <NotificationBell />
              <Link href="/chat" className="text-slate-300 hover:text-white transition-colors">
                Chat
              </Link>
              <Link href="/feedback" className="text-slate-400 hover:text-red-400 transition-colors text-sm flex items-center gap-1.5">
                <Bug className="w-3.5 h-3.5" /> Report Bug
              </Link>
              <div className="flex items-center gap-5 pl-5 border-l border-slate-700">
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
                  title="Sign out"
                  className="flex items-center gap-1.5 bg-slate-800 hover:bg-red-950 border border-slate-700 hover:border-red-800 text-slate-400 hover:text-red-400 transition-all text-xs font-medium px-2.5 py-1.5 rounded-full"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <Link href="/listings" className="text-slate-300 hover:text-white transition-colors">
                Browse
              </Link>
              <Link
                href="/login"
                className="flex items-center gap-2 bg-white hover:bg-gray-100 text-gray-900 font-semibold text-sm px-4 py-2 rounded-xl transition-colors"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Sign in with VIT Gmail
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
              <NotificationBell />
              <Link href="/settings/privacy" className="block text-slate-300" onClick={() => setMenuOpen(false)}>Settings</Link>
              <Link href="/feedback" className="flex items-center gap-1.5 text-red-400 hover:text-red-300" onClick={() => setMenuOpen(false)}><Bug className="w-4 h-4" /> Report a Bug</Link>
              <button onClick={() => signOut({ callbackUrl: "/" })} className="flex items-center gap-2 text-red-400 text-sm">
                <LogOut className="w-4 h-4" /> Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/listings" className="block text-slate-300" onClick={() => setMenuOpen(false)}>Browse</Link>
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-center gap-2 bg-white hover:bg-gray-100 text-gray-900 font-semibold text-sm py-2.5 rounded-xl transition-colors"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Sign in with VIT Gmail
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
