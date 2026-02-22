import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import React from "react";
import ColorBends from "@/components/ColorBends";
import ShinyText from "@/components/ShinyText";
import BubbleMenu from "@/components/BubbleMenu";

export default async function HomePage() {
  const session = await getServerSession(authOptions);
  const isLoggedIn = !!session;

  return (
    <div className="relative overflow-hidden">
      {/* Hero section */}
      <div className="relative">
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <ColorBends
          colors={["#3b82f6", "#6366f1", "#8b5cf6", "#2563eb", "#60a5fa", "#a78bfa"]}
          rotation={30}
          speed={0.2}
          scale={1.4}
          frequency={0.9}
          warpStrength={1.2}
          mouseInfluence={0.4}
          parallax={0.2}
          noise={0.04}
          transparent
        />
        {/* Overlay to keep text readable */}
        <div className="absolute inset-0 bg-slate-950/70" />
      </div>
      <div className="relative max-w-6xl mx-auto px-4 pt-24 pb-32 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 bg-blue-950 border border-blue-800 text-blue-300 px-4 py-1.5 rounded-full text-sm font-medium mb-8">
          <span className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
          VIT Students Only  @vitstudent.ac.in
        </div>

        <h1 className="text-5xl md:text-7xl font-black text-white mb-6 leading-tight">
          Find Your{" "}
          <ShinyText
            text="Roommate"
            color="#3b82f6"
            shineColor="#ffffff"
            speed={3}
            spread={120}
            pauseOnHover
          />
          <br />
          Stay Anonymous
        </h1>

        <p className="text-xl text-slate-400 max-w-2xl mx-auto mb-12 leading-relaxed">
          Browse and post rooms at VIT using only your campus alias. 
          No real names. No photos. No financial details — just bedsharing, done securely.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          {!isLoggedIn && (
            <Link href="/login" className="btn-primary text-lg px-10 py-4">
              Get Started Free
            </Link>
          )}
          <Link href="/listings" className="btn-secondary text-lg px-10 py-4">
            Browse Rooms
          </Link>
        </div>
      </div>
      </div>

      {/* Features bubble menu */}
      <div className="relative h-[520px] md:h-[640px] overflow-hidden bg-slate-950">
        <BubbleMenu
          logo={
            <span className="text-sm md:text-base font-bold text-white tracking-wide">
              <span className="text-blue-400">Vi</span>Tenant
            </span>
          }
          menuBg="#0f172a"
          menuContentColor="#e2e8f0"
          menuAriaLabel="Explore features"
          animationEase="back.out(1.5)"
          animationDuration={0.5}
          staggerDelay={0.1}
          defaultOpen
          items={[
            { label: "100% Anonymous", href: "/listings", ariaLabel: "Anonymous", rotation: -6, hoverStyles: { bgColor: "#1d4ed8", textColor: "#ffffff" } },
            { label: "VIT Verified", href: "/listings", ariaLabel: "Verified", rotation: 4, hoverStyles: { bgColor: "#15803d", textColor: "#ffffff" } },
            { label: "Bed Tracking", href: "/listings", ariaLabel: "Beds", rotation: -4, hoverStyles: { bgColor: "#7e22ce", textColor: "#ffffff" } },
            { label: "Anonymous Chat", href: "/chat", ariaLabel: "Chat", rotation: 6, hoverStyles: { bgColor: "#0e7490", textColor: "#ffffff" } },
            { label: "Private by Design", href: "/listings", ariaLabel: "Private", rotation: -8, hoverStyles: { bgColor: "#92400e", textColor: "#ffffff" } },
            { label: "Safe Community", href: "/listings", ariaLabel: "Safe", rotation: 5, hoverStyles: { bgColor: "#9f1239", textColor: "#ffffff" } },
          ]}
        />
        {/* Hint text shown when menu is closed */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none">
          <p className="text-slate-500 text-sm tracking-widest uppercase mb-2">Tap the button to explore</p>
          <h2 className="text-3xl md:text-5xl font-black text-white">Why ViTenant?</h2>
        </div>
      </div>

      {/* How it works */}
      <div className="bg-slate-900/50 border-y border-slate-800 py-20">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center text-white mb-12">How It Works</h2>
          <div className="grid md:grid-cols-4 gap-8 text-center">
            {[
              { step: "1", title: "Sign Up", desc: "Use your @vitstudent.ac.in email" },
              { step: "2", title: "Get Alias", desc: "Receive a random campus alias" },
              { step: "3", title: "Post or Browse", desc: "List your room or find one" },
              { step: "4", title: "Connect Safely", desc: "Chat anonymously and move in" },
            ].map((s) => (
              <div key={s.step}>
                <div className="w-12 h-12 rounded-full bg-blue-600 text-white font-bold text-xl flex items-center justify-center mx-auto mb-4">
                  {s.step}
                </div>
                <h3 className="font-semibold text-white mb-1">{s.title}</h3>
                <p className="text-slate-400 text-sm">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
}
