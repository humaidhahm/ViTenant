import Link from "next/link";
import { Bug } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-800 bg-slate-900/60 mt-auto">
      <div className="max-w-6xl mx-auto px-4 pt-5 pb-2 text-center text-xs text-slate-600">
        ViTenant is an independent student project and is <strong className="text-slate-500">not affiliated with, endorsed by, or officially associated with VIT (Vellore Institute of Technology)</strong> in any way. All trademarks belong to their respective owners.
      </div>
      <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-slate-500">
        <p>
          <span className="font-semibold">
            <span className="text-blue-500">Vi</span>
            <span className="text-slate-300">Tenant</span>
          </span>{" "}
          — VIT&apos;s anonymous roommate finder
        </p>
        <div className="flex items-center gap-5">
          <Link
            href="/feedback"
            className="hover:text-red-400 transition-colors flex items-center gap-1.5"
          >
            <Bug className="w-3.5 h-3.5" /> Report a Bug
          </Link>
          <Link href="/listings" className="hover:text-slate-300 transition-colors">
            Browse Rooms
          </Link>
          <Link href="/settings/privacy" className="hover:text-slate-300 transition-colors">
            Settings
          </Link>
          <Link href="/terms" className="hover:text-slate-300 transition-colors">
            Terms &amp; Privacy
          </Link>
        </div>
      </div>
    </footer>
  );
}
