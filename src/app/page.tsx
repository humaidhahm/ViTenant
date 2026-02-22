import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { EyeOff, ShieldCheck, BedDouble, MessageCircle, Lock, Shield } from "lucide-react";
import React from "react";
import ColorBends from "@/components/ColorBends";
import MetallicPaint from "@/components/MetallicPaint";

export default async function HomePage() {
  const session = await getServerSession(authOptions);
  const isLoggedIn = !!session;

  return (
    <div className="relative overflow-hidden">
      {/* Hero section */}
      <div className="relative">
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <ColorBends
          colors={["#1a2f6e", "#111f55", "#0e1640", "#1e0f56"]}
          rotation={30}
          speed={0.15}
          scale={1.1}
          frequency={1.0}
          warpStrength={0.7}
          mouseInfluence={0.3}
          parallax={0.2}
          noise={0.04}
          transparent
        />
        {/* Subtle dim overlay to keep text readable */}
        <div className="absolute inset-0 bg-slate-950/30" />
      </div>
      <div className="relative max-w-6xl mx-auto px-4 pt-24 pb-32 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 bg-blue-950 border border-blue-800 text-blue-300 px-4 py-1.5 rounded-full text-sm font-medium mb-8">
          <span className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
          VIT Students Only  @vitstudent.ac.in
        </div>

        <h1 className="text-5xl md:text-7xl font-black text-white mb-6 leading-tight">
          Find Your{" "}
          <span className="inline-block align-middle w-[320px] h-[70px] md:w-[680px] md:h-[148px]">
            <MetallicPaint
              imageSrc="/roommate.svg"
              speed={0.3}
              brightness={2.5}
              contrast={0.5}
              liquid={0.8}
              scale={4}
              refraction={0.015}
              chromaticSpread={2}
              lightColor="#e0eeff"
              darkColor="#0a1628"
              tintColor="#a8c8ff"
              waveAmplitude={1.2}
              noiseScale={0.5}
              fresnel={1.2}
              mouseAnimation
            />
          </span>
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

      {/* Features grid */}
      <div className="max-w-6xl mx-auto px-4 pb-24">
        <div className="grid md:grid-cols-3 gap-6">
          <FeatureCard
            icon={<EyeOff className="w-7 h-7 text-blue-400" />}
            title="100% Anonymous"
            desc="Your real identity stays hidden. You're assigned a fun campus alias like VIT_Falcon_27."
          />
          <FeatureCard
            icon={<ShieldCheck className="w-7 h-7 text-green-400" />}
            title="VIT Verified"
            desc="Only students with @vitstudent.ac.in email can register. Everyone is verified."
          />
          <FeatureCard
            icon={<BedDouble className="w-7 h-7 text-purple-400" />}
            title="Bed Tracking"
            desc="See exactly how many beds are available in each room. No guesswork."
          />
          <FeatureCard
            icon={<MessageCircle className="w-7 h-7 text-cyan-400" />}
            title="Anonymous Chat"
            desc="Chat with potential roommates using aliases only. Chose to reveal identity mutually."
          />
          <FeatureCard
            icon={<Lock className="w-7 h-7 text-yellow-400" />}
            title="Private by Design"
            desc="No photos, no phone numbers, no emails shown publicly. Your data is protected."
          />
          <FeatureCard
            icon={<Shield className="w-7 h-7 text-red-400" />}
            title="Safe Community"
            desc="Report & block abusive users. Rate limits prevent spam. Audit logs keep it honest."
          />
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

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="card hover:border-slate-700 transition-colors">
      <div className="mb-3">{icon}</div>
      <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
      <p className="text-slate-400 text-sm leading-relaxed">{desc}</p>
    </div>
  );
}