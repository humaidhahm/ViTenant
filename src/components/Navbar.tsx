"use client";
import Link from "next/link";
import Image from "next/image";
import { useSession, signOut, signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  LayoutGrid,
  PlusCircle,
  MessageCircle,
  Bell,
  UserCircle,
  HelpCircle,
  Bug,
  LogOut,
  GraduationCap,
  Wand2,
  ClipboardList,
} from "lucide-react";
import Dock, { type DockItemData } from "@/components/Dock";

const GoogleIcon = () => (
  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
  </svg>
);

function ProfileIcon({ src }: { src?: string | null }) {
  if (src) {
    return (
      <Image
        src={src}
        alt="Profile"
        width={22}
        height={22}
        className="rounded-full object-cover"
      />
    );
  }
  return <UserCircle className="w-[18px] h-[18px] text-pink-400" />;
}

/* ── Notification bell rendered inside the dock ── */
function NotificationBell({ total }: { total: number }) {
  return (
    <div className="relative" onPointerDown={(e) => e.stopPropagation()}>
      <Bell className="w-[18px] h-[18px] text-yellow-400" />
      {total > 0 && (
        <span className="absolute -top-1.5 -right-1.5 min-w-[15px] h-[15px] bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center px-0.5 leading-none">
          {total > 99 ? "99+" : total}
        </span>
      )}
    </div>
  );
}

interface NotificationCounts {
  requests: number;
  messages: number;
}

/* ── Dropdown panel attached to the Alerts dock item ── */
function NotificationsPopover({
  counts,
  onNavigate,
}: {
  counts: NotificationCounts;
  onNavigate: () => void;
}) {
  const total = counts.requests + counts.messages;

  return (
    <div className="w-72 rounded-2xl border border-transparent bg-slate-900/80 backdrop-blur-md shadow-2xl p-2.5">
      <div className="flex items-center justify-between px-2.5 pt-1 pb-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Alerts
        </span>
        {total > 0 && (
          <span className="bg-red-500 text-white text-[9px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 leading-none">
            {total > 99 ? "99+" : total}
          </span>
        )}
      </div>
      <div className="space-y-1.5">
        <Link
          href="/requests"
          onClick={onNavigate}
          className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-transparent transition-colors shadow-sm"
        >
          <span className="w-9 h-9 rounded-full bg-slate-900/75 flex items-center justify-center shrink-0">
            <ClipboardList className="w-4 h-4 text-orange-400" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-slate-100 leading-tight">Pending Requests</p>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-tight">
              {counts.requests > 0 ? `${counts.requests} awaiting your response` : "No pending requests"}
            </p>
          </div>
          {counts.requests > 0 && (
            <span className="bg-orange-500 text-white text-[9px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 shrink-0">
              {counts.requests}
            </span>
          )}
        </Link>
        <Link
          href="/chat"
          onClick={onNavigate}
          className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-transparent transition-colors shadow-sm"
        >
          <span className="w-9 h-9 rounded-full bg-slate-900/75 flex items-center justify-center shrink-0">
            <MessageCircle className="w-4 h-4 text-cyan-400" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-slate-100 leading-tight">Unread Messages</p>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-tight">
              {counts.messages > 0 ? `${counts.messages} unread` : "No unread messages"}
            </p>
          </div>
          {counts.messages > 0 && (
            <span className="bg-cyan-500 text-white text-[9px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 shrink-0">
              {counts.messages}
            </span>
          )}
        </Link>
      </div>
    </div>
  );
}

export function Navbar() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const profileImg = session?.user?.image;
  const [scrolled, setScrolled] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [counts, setCounts] = useState<NotificationCounts>({ requests: 0, messages: 0 });
  const notifRef = useRef<HTMLDivElement>(null);
  const totalAlerts = counts.requests + counts.messages;

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 10);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setNotifOpen(false);
  }, [status]);

  useEffect(() => {
    if (status !== "authenticated") {
      setCounts({ requests: 0, messages: 0 });
      return;
    }
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/notifications");
        if (res.ok) {
          const d = await res.json();
          if (!cancelled) {
            setCounts({ requests: d.requests ?? 0, messages: d.messages ?? 0 });
          }
        }
      } catch {}
    }
    load();
    const id = setInterval(load, 60_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [status, notifOpen]);

  useEffect(() => {
    if (!notifOpen) return;
    function onPointerDown(e: PointerEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setNotifOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [notifOpen]);

  const alertsItem: DockItemData = {
    icon: <NotificationBell total={totalAlerts} />,
    label: "Alerts",
    onClick: () => setNotifOpen((open) => !open),
    panel: notifOpen ? (
      <div ref={notifRef}>
        <NotificationsPopover counts={counts} onNavigate={() => setNotifOpen(false)} />
      </div>
    ) : undefined,
  };

  const goToFaq = () => {
    if (window.location.pathname === "/") {
      const el = document.getElementById("faq");
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY - 100;
        window.scrollTo({ top: y, behavior: "smooth" });
      }
    } else {
      router.push("/#faq");
    }
  };

  const authedItems: DockItemData[] = [
    alertsItem,
    {
      icon: <MessageCircle className="w-[18px] h-[18px] text-cyan-400" />,
      label: "Chat",
      onClick: () => router.push("/chat"),
    },
    {
      icon: <LayoutGrid className="w-[18px] h-[18px] text-teal-400" />,
      label: "Listings",
      onClick: () => router.push("/listings"),
    },
    {
      icon: <PlusCircle className="w-[18px] h-[18px] text-fuchsia-400" />,
      label: "Post",
      onClick: () => router.push("/listings/create"),
    },
    {
      icon: <ProfileIcon src={profileImg} />,
      label: "Profile",
      onClick: () => router.push("/profile"),
    },
    { icon: <></>, label: "", onClick: () => {}, separator: true },
    {
      icon: <Wand2 className="w-[18px] h-[18px] text-violet-400" />,
      label: "Predict",
      title: "Predict Room",
      onClick: () => router.push("/predict"),
    },
    {
      icon: <GraduationCap className="w-[18px] h-[18px] text-yellow-300" />,
      label: "2026 Archive",
      title: "2026 Archive Session",
      onClick: () => router.push("/archive-2026"),
    },
  ];

  const guestItems: DockItemData[] = [
    alertsItem,
    {
      icon: <LayoutGrid className="w-[18px] h-[18px] text-emerald-400" />,
      label: "Listings",
      onClick: () => router.push("/listings"),
    },
    {
      icon: <HelpCircle className="w-[18px] h-[18px] text-cyan-400" />,
      label: "FAQ",
      onClick: goToFaq,
    },
  ];

  const dockItems = status === "authenticated" ? authedItems : guestItems;

  const mobileCoreItems: DockItemData[] = status === "authenticated"
    ? [
        { icon: <MessageCircle className="w-[18px] h-[18px] text-cyan-400" />, label: "Chat", onClick: () => router.push("/chat") },
        { icon: <LayoutGrid className="w-[18px] h-[18px] text-teal-400" />, label: "Listings", onClick: () => router.push("/listings") },
        { icon: <PlusCircle className="w-[18px] h-[18px] text-fuchsia-400" />, label: "Post", onClick: () => router.push("/listings/create") },
        { icon: <Wand2 className="w-[18px] h-[18px] text-violet-400" />, label: "Predict", onClick: () => router.push("/predict") },
        { icon: <GraduationCap className="w-[18px] h-[18px] text-yellow-300" />, label: "Archive", onClick: () => router.push("/archive-2026") },
        { icon: <ProfileIcon src={profileImg} />, label: "Profile", onClick: () => router.push("/profile") },
      ]
    : [
        { icon: <NotificationBell total={0} />, label: "Alerts", onClick: () => router.push("/login") },
        { icon: <LayoutGrid className="w-[18px] h-[18px] text-emerald-400" />, label: "Listings", onClick: () => router.push("/listings") },
        { icon: <HelpCircle className="w-[18px] h-[18px] text-cyan-400" />, label: "FAQ", onClick: goToFaq },
      ];

  return (
    <>
      {/* Top-left logo */}
      <div className="fixed top-0 left-0 z-50 px-3.5 sm:px-5 py-3">
        <Link href="/" className="flex items-center gap-2 sm:gap-3">
          <span className="relative inline-flex shrink-0">
            <Image
              src="/logo.png"
              alt="ViTenant 2.0"
              width={34}
              height={34}
              className="rounded-lg sm:w-[38px] sm:h-[38px]"
            />
            <span className="absolute -top-1.5 -right-2 rounded-full bg-blue-500 px-1.5 py-0.5 text-[9px] font-extrabold leading-none tracking-tight text-white ring-2 ring-[#020308]">
              2.0
            </span>
          </span>
          {/* Text collapses to zero-width when scrolled */}
          <span
            className={`overflow-hidden whitespace-nowrap transition-all duration-300 ease-in-out ${
              scrolled ? "max-w-0 opacity-0" : "max-w-[160px] opacity-100"
            }`}
          >
            <span className="text-xl sm:text-2xl font-black tracking-tight">
              <span className="text-blue-500">Vi</span>
              <span className="text-white">Tenant</span>
            </span>
          </span>
        </Link>
      </div>

      {/* Top-right: sign-in button for guests, util group for authenticated users */}
      {status === "unauthenticated" ? (
        <div className="fixed top-0 right-0 z-50 px-3.5 sm:px-5 py-3">
          <button
            onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
            className="flex items-center gap-2 bg-white hover:bg-gray-100 text-gray-900 font-semibold text-xs sm:text-sm px-3 sm:px-4 py-2 rounded-xl transition-colors shadow-md"
          >
            <GoogleIcon />
            <span className="hidden sm:inline">Sign in with VIT Gmail</span>
            <span className="sm:hidden">Sign In</span>
          </button>
        </div>
      ) : status === "authenticated" ? (
        <div className="fixed top-0 right-0 z-50 px-3.5 sm:px-5 py-3 flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={() => router.push("/requests")}
            title="Alerts"
            className="sm:hidden flex items-center justify-center w-8 h-8 rounded-xl bg-slate-800/80 text-yellow-400 backdrop-blur-sm border border-transparent"
          >
            <NotificationBell total={totalAlerts} />
          </button>
          <button
            onClick={goToFaq}
            title="FAQ"
            className="hidden sm:flex items-center justify-center w-9 h-9 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors backdrop-blur-sm border border-transparent"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <button
            onClick={() => router.push("/feedback")}
            title="Report a Bug"
            className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors backdrop-blur-sm border border-transparent"
          >
            <Bug className="w-4 h-4" />
          </button>
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            title="Sign Out"
            className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-rose-950/80 hover:bg-rose-900 text-rose-400 hover:text-rose-300 transition-colors backdrop-blur-sm border border-transparent"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      ) : null}

      {/* Top dock — desktop only */}
      <div className="hidden sm:flex fixed top-0 left-0 right-0 z-40 justify-center pointer-events-none pl-[200px] pr-[160px]">
        <div className="pointer-events-auto">
          <Dock items={dockItems} />
        </div>
      </div>

      {/* Bottom tab bar — mobile only */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-50 bg-slate-900/90 backdrop-blur-md flex items-stretch pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.4)]">
        {mobileCoreItems.filter(item => !item.separator).map((item, i) => (
          <button
            key={i}
            onClick={item.onClick}
            className="flex flex-col items-center justify-center flex-1 gap-1 py-2.5 text-slate-400 active:text-white transition-colors min-w-0 px-0.5"
          >
            <span className="flex items-center justify-center w-6 h-6">{item.icon}</span>
            <span className="text-[9px] font-medium leading-none truncate w-full text-center">{item.label}</span>
          </button>
        ))}
      </div>
    </>
  );
}
