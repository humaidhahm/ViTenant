import Link from "next/link";
import { Bug } from "lucide-react";

export function Footer() {
  return (
    <footer className="w-full bg-transparent pb-28 sm:pb-6">
      <div className="w-full border-t border-slate-700/50" />
      <div className="max-w-4xl mx-auto px-6 pt-5 pb-2 text-center text-xs text-slate-600 leading-relaxed">
        ViTenant is an independent student project and is{" "}
        <strong className="text-slate-500">
          not affiliated with, endorsed by, or officially associated with VIT (Vellore Institute of Technology)
        </strong>{" "}
        in any way. All trademarks belong to their respective owners.
      </div>
      <div className="max-w-4xl mx-auto px-6 py-4 flex flex-col items-center gap-3 text-sm text-slate-500">
        <p className="text-center">
          <span className="font-semibold">
            <span className="text-blue-500">Vi</span>
            <span className="text-slate-300">Tenant</span>
          </span>{" "}
          &mdash; VIT&apos;s anonymous roommate finder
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
          <Link href="/profile" className="hover:text-slate-300 transition-colors">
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

