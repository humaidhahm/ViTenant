"use client";

import Link from "next/link";
import React, { useState } from "react";
import dynamic from "next/dynamic";
import { ChevronDown, Wand2 } from "lucide-react";

const ColorBends = dynamic(() => import("@/components/ColorBends"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 bg-gradient-to-br from-blue-950/60 via-indigo-950/50 to-slate-950" />
  ),
});
const ShinyText = dynamic(() => import("@/components/ShinyText"), {
  ssr: false,
  loading: () => <span className="text-blue-400">Roommate</span>,
});
const FeaturePills = dynamic(() => import("@/components/FeaturePills"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center py-16">
      <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  ),
});

export function HomeContent({ isLoggedIn }: { isLoggedIn: boolean }) {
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
          <div className="absolute inset-0 bg-slate-950/70" />
        </div>
        <div className="relative max-w-6xl mx-auto px-4 pt-24 pb-32 text-center">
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

          <div className="flex flex-col items-center sm:flex-row gap-4 justify-center">
            {!isLoggedIn && (
              <Link href="/login" className="btn-primary text-lg px-10 py-4">
                Get Started Free
              </Link>
            )}
            <Link href="/listings" className="btn-secondary text-lg px-10 py-4">
              Browse Rooms
            </Link>
            <Link href="/predict" className="text-lg px-10 py-4 rounded-xl font-semibold flex items-center gap-2 bg-violet-600 hover:bg-violet-500 text-white transition-all duration-200 shadow-[0_0_18px_4px_rgba(139,92,246,0.45)] hover:shadow-[0_0_28px_8px_rgba(139,92,246,0.6)]">
              <Wand2 className="w-5 h-5" /> Predict My Room
            </Link>
          </div>
        </div>
      </div>

      {/* Features pills */}
      <section className="relative bg-slate-900 border-t border-b border-slate-800 py-24 px-6 overflow-visible">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-5xl font-black text-blue-400">Features</h2>
            <div className="mt-4 mx-auto w-16 h-1 rounded-full bg-blue-600" />
          </div>
          <FeaturePills />
        </div>
      </section>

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

      {/* FAQ */}
      <FaqSection />
    </div>
  );
}

const FAQS = [
  {
    q: "Is ViTenant only for VIT students?",
    a: "Yes. You need a valid @vitstudent.ac.in email address to create an account. This keeps the platform trusted and VIT-exclusive.",
  },
  {
    q: "Is it free to use?",
    a: "Completely free. Creating an account, browsing listings, and sending join requests costs nothing.",
  },
  {
    q: "Why do I get an alias instead of using my real name?",
    a: "Your alias keeps you anonymous while you're exploring. You decide when (or whether) to share personal details — only after you've connected with someone you trust.",
  },
  {
    q: "How do I find a room?",
    a: "Head to Browse Rooms, filter by gender, year, NRI status, and more, then send a join request to a listing that suits you.",
  },
  {
    q: "Can I withdraw a request I already sent?",
    a: "Yes. Go to Join Requests → Sent Requests and click Withdraw on any pending request. Once a request is accepted or rejected, it can no longer be withdrawn.",
  },
  {
    q: "What happens after my request is accepted?",
    a: "A private chat is automatically opened between you and the listing owner so you can discuss the details securely.",
  },
  {
    q: "Can I report or block someone?",
    a: "Yes. Every user profile has report and block options. Blocked users can't see your listings or send you requests.",
  },
  {
    q: "Is my personal information safe?",
    a: "Your details are only visible to verified VIT users on the platform. We never share your data with third parties.",
  },
];

function FaqSection() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section className="bg-slate-950 border-t border-slate-800 py-24 px-4" id="faq">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-5xl font-black text-blue-400">FAQs</h2>
          <div className="mt-4 mx-auto w-16 h-1 rounded-full bg-blue-600" />
          <p className="text-slate-400 mt-4">Everything you need to know before moving in.</p>
        </div>
        <div className="space-y-5">
          {FAQS.map((faq, i) => (
            <div
              key={i}
              className="border border-slate-800 rounded-xl overflow-hidden bg-slate-900/50"
            >
              <button
                className="w-full flex items-center justify-between px-5 py-4 text-left gap-4 group"
                onClick={() => setOpen(open === i ? null : i)}
              >
                <span className="text-white font-medium text-sm md:text-base group-hover:text-blue-300 transition-colors">
                  {faq.q}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                    open === i ? "rotate-180 text-blue-400" : ""
                  }`}
                />
              </button>
              {open === i && (
                <div className="px-5 pb-5 text-slate-400 text-sm leading-relaxed border-t border-slate-800 pt-3">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
