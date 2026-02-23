import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { AdminLogoutButton } from "@/components/AdminLogoutButton";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin — ViTenant" };

const COOKIE = "admin_token";
const NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/feedback", label: "Feedback" },
  { href: "/admin/users", label: "Users" },
];

export default async function AdminPortalLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE)?.value;
  if (!token || token !== process.env.ADMIN_PASSWORD) {
    redirect("/admin/login");
  }

  return (
    <div className="min-h-screen bg-[#0a0c10] text-white">
      {/* Sidebar */}
      <aside className="fixed top-0 left-0 h-full w-52 bg-slate-900 border-r border-slate-800 flex flex-col z-50">
        <div className="px-5 py-5 border-b border-slate-800">
          <p className="font-black text-lg">
            <span className="text-blue-500">Vi</span>Tenant
          </p>
          <p className="text-[10px] text-slate-500 font-semibold tracking-widest uppercase mt-0.5">Admin Portal</p>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-0.5">
          {NAV.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="block px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="px-5 py-4 border-t border-slate-800">
          <AdminLogoutButton />
        </div>
      </aside>

      {/* Main content */}
      <main className="ml-52 p-8 min-h-screen">{children}</main>
    </div>
  );
}
