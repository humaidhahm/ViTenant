import Link from "next/link";
import { Bug } from "lucide-react";

export function Footer() {
  return (
    <footer className="w-full bg-transparent mt-auto pt-3 pb-24 sm:pb-4">
      <div className="w-full border-t border-transparent mb-3" />
      <p className="text-center text-xs text-slate-600 leading-relaxed px-6 max-w-3xl mx-auto">
        ViTenant 2.0 is an independent student project and is{" "}
        <strong className="text-slate-500">
          not affiliated with, endorsed by, or officially associated with VIT (Vellore Institute of Technology)
        </strong>{" "}
        in any way. All trademarks belong to their respective owners.
      </p>
      <div className="flex items-center justify-center gap-5 mt-3 text-sm text-slate-500">
        <Link href="/feedback" className="hover:text-red-400 transition-colors flex items-center gap-1.5">
          <Bug className="w-3.5 h-3.5" /> Report a Bug
        </Link>
        <Link href="/profile" className="hover:text-slate-300 transition-colors">Settings</Link>
        <Link href="/terms" className="hover:text-slate-300 transition-colors">Terms &amp; Privacy</Link>
      </div>
    </footer>
  );
}


