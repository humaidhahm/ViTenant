"use client";

import Link from "next/link";
import React, { useState } from "react";
import dynamic from "next/dynamic";
import { ArrowRight, Calendar, ChevronDown, MapPin } from "lucide-react";

const FeaturePills = dynamic(() => import("@/components/FeaturePills"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center py-16">
      <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  ),
});

export function HomeContent() {
  return (
    <div className="relative overflow-hidden">
      {/* Hero section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(148,163,184,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.07) 1px, transparent 1px)",
              backgroundSize: "64px 64px",
              maskImage: "radial-gradient(ellipse 75% 65% at 50% 35%, black 20%, transparent 75%)",
              WebkitMaskImage: "radial-gradient(ellipse 75% 65% at 50% 35%, black 20%, transparent 75%)",
            }}
          />
          <div className="absolute left-1/2 top-[-20rem] h-[38rem] w-[64rem] -translate-x-1/2 rounded-full bg-blue-600/[0.08] blur-[140px]" />
        </div>

        <div className="relative mx-auto flex min-h-[calc(100svh-4rem)] max-w-6xl items-center px-4 py-14 sm:px-6 sm:py-16">
          <div className="grid w-full items-center gap-12 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-14">
            {/* Left: headline + actions */}
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-500">
                For @vitstudent.ac.in students
              </p>

              <h1 className="mt-5 text-[2.5rem] font-semibold leading-[1.06] tracking-[-0.035em] text-white sm:text-5xl lg:text-[3.9rem]">
                Find your roommate.
                <br />
                <span className="text-blue-400">Stay anonymous.</span>
              </h1>

              <p className="mt-6 max-w-lg text-base leading-relaxed text-slate-400 sm:text-lg">
                Browse and post rooms at VIT using only your campus alias — no real names,
                no photos, no financial details.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  href="/login"
                  className="inline-flex h-11 items-center justify-center rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
                >
                  Sign in with VIT email
                </Link>
                <Link
                  href="/listings"
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/60 px-5 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800/80"
                >
                  Browse rooms
                </Link>
                <Link
                  href="/predict"
                  className="group inline-flex h-11 items-center justify-center gap-1.5 px-2 text-sm font-medium text-slate-300 transition-colors hover:text-white"
                >
                  Predict your room
                  <ArrowRight className="h-4 w-4 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-400" />
                </Link>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-slate-800/80 pt-5 text-xs text-slate-500">
                <span>Verified VIT accounts only</span>
                <span className="text-slate-700">·</span>
                <span>No names or photos</span>
                <span className="text-slate-700">·</span>
                <span>Free to use</span>
              </div>
            </div>

            {/* Right: product preview */}
            <div className="relative hidden lg:block" aria-hidden="true">
              <div className="rounded-2xl border border-slate-800 bg-[#060a18] p-5 shadow-[0_28px_70px_-28px_rgba(0,0,0,0.95)]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">
                    Room listing
                  </span>
                  <span className="rounded-full bg-teal-950/70 px-2.5 py-0.5 text-[10px] font-semibold text-teal-300">
                    Needs roommate
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-blue-950 px-2.5 py-0.5 text-xs font-medium text-blue-300">
                    AC · Men&apos;s Hostel
                  </span>
                  <span className="rounded-full bg-emerald-950 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                    2 beds free
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-semibold text-white">
                  3-bed AC room · T Block
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                  One of three beds filled. Quiet floor, close to the mess and classes.
                </p>

                <div className="mt-4 space-y-1.5 text-sm text-slate-400">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-slate-500" /> T Block · Men&apos;s Hostel
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-slate-500" /> Available from 7 Mar 2026
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-slate-800/80 pt-4">
                  <span className="font-mono text-sm text-blue-400">Anon-4821</span>
                  <span className="rounded-full bg-blue-950/70 px-2 py-0.5 text-[10px] font-medium text-blue-300">
                    2nd Year
                  </span>
                  <span className="rounded-full bg-fuchsia-950/70 px-2 py-0.5 text-[10px] font-medium text-fuchsia-300">
                    Rank 1,240
                  </span>
                </div>
              </div>

              <div className="ml-auto mt-3 w-[78%] rounded-xl border border-slate-800 bg-[#080d1c] p-4 shadow-[0_18px_45px_-22px_rgba(0,0,0,0.95)]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">
                    Room predictor
                  </span>
                  <span className="truncate text-[11px] text-slate-500">T Block · 3-bed AC</span>
                </div>
                <div className="mt-2 flex items-end justify-between gap-3">
                  <span className="text-2xl font-semibold tracking-tight text-white">96.6%</span>
                  <span className="pb-1 text-xs text-slate-500">predicted chance</span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full w-[96.6%] rounded-full bg-blue-500" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features pills */}
      <section className="relative bg-slate-900 border-t border-b border-slate-800 py-16 sm:py-24 px-4 sm:px-6 overflow-visible">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10 sm:mb-12">
            <h2 className="text-3xl md:text-5xl font-black text-blue-400">Features</h2>
            <div className="mt-4 mx-auto w-16 h-1 rounded-full bg-blue-600" />
          </div>
          <FeaturePills />
        </div>
      </section>

      {/* How it works */}
      <div className="bg-slate-900/50 border-y border-transparent py-14 sm:py-20">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-white mb-10 sm:mb-12">How It Works</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8 text-center">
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
    <section className="bg-slate-950 border-t border-transparent py-16 sm:py-24 px-4" id="faq">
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
              className="border border-transparent rounded-xl overflow-hidden bg-slate-900/50"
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
                <div className="px-5 pb-5 text-slate-400 text-sm leading-relaxed border-t border-transparent pt-3">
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
