import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex items-center justify-center px-4 pt-20 sm:pt-28">
      <div className="text-center max-w-sm">
        <div className="text-7xl font-black text-slate-800 mb-2">404</div>
        <h1 className="text-2xl font-bold text-white mb-3">Page not found</h1>
        <p className="text-slate-400 mb-8">
          This page doesn&apos;t exist or the room listing may have been removed.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/" className="btn-primary px-6 py-2.5">
            Go Home
          </Link>
          <Link href="/listings" className="btn-secondary px-6 py-2.5">
            Browse Rooms
          </Link>
        </div>
      </div>
    </div>
  );
}
