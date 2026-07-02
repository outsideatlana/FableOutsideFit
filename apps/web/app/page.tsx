import Link from "next/link";
import {
  Activity, Apple, Bell, Brain, Dumbbell, Heart, RotateCcw, TrendingUp, Zap,
} from "lucide-react";

// Landing page — server component, honest copy (no fabricated stats).
const BLUE = "#3b82f6", CYAN = "#22d3ee", CARD = "#13131a", CARD2 = "#1a1a24";
const BORDER = "rgba(255,255,255,0.07)", INK = "#f0f0f5", MUTE = "#6b6b80";

const FEATURES = [
  { icon: Dumbbell, label: "Guided Workouts", color: BLUE },
  { icon: RotateCcw, label: "Manual Rep Counter", color: CYAN },
  { icon: Brain, label: "AI Workout Plans", color: "#a855f7" },
  { icon: Apple, label: "Food & Macro Tracking", color: "#22c55e" },
  { icon: Activity, label: "Muscle Activation Maps", color: "#f97316" },
  { icon: TrendingUp, label: "Progress Analytics", color: "#f59e0b" },
  { icon: Heart, label: "Health Metrics", color: "#ef4444" },
  { icon: Bell, label: "Smart Reminders", color: CYAN },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh" style={{ background: "#0a0a0f" }}>
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4"
        style={{ background: "rgba(10,10,15,0.9)", backdropFilter: "blur(12px)", borderBottom: `1px solid ${BORDER}` }}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: `linear-gradient(135deg, ${BLUE}, ${CYAN})` }}>
            <Zap size={14} color="#fff" />
          </div>
          <span className="font-black" style={{ color: INK, letterSpacing: "-0.02em" }}>FitCommand</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm" style={{ color: MUTE }}>Log in</Link>
          <Link href="/signup" className="px-3 py-1.5 rounded-lg text-xs font-semibold"
            style={{ background: BLUE, color: "#fff" }}>
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <div className="relative overflow-hidden pt-16">
        <div className="absolute inset-0"
          style={{ background: "radial-gradient(ellipse 80% 60% at 50% -10%, #3b82f620, transparent)" }} />
        <div className="max-w-6xl mx-auto px-6 pt-20 pb-24 text-center relative">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-6"
            style={{ background: BLUE + "20", color: BLUE, border: `1px solid ${BLUE}30` }}>
            <Zap size={12} /> Performance Analytics · AI Training · Nutrition
          </div>
          <h1 className="text-5xl md:text-7xl font-black leading-none tracking-tight mb-4"
            style={{ color: INK, letterSpacing: "-0.03em" }}>
            Your fitness<br />
            <span style={{
              background: `linear-gradient(135deg, ${BLUE}, ${CYAN})`,
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            }}>
              command center.
            </span>
          </h1>
          <p className="text-lg max-w-2xl mx-auto mb-10" style={{ color: MUTE }}>
            Track workouts, count reps, log meals, visualize muscles, and build better routines from one dashboard.
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <Link href="/signup"
              className="px-6 py-3 rounded-xl font-bold text-base transition-all hover:scale-105 inline-block"
              style={{ background: `linear-gradient(135deg, ${BLUE}, ${CYAN})`, color: "#fff" }}>
              Start Tracking
            </Link>
            <Link href="/login"
              className="px-6 py-3 rounded-xl font-bold text-base inline-block"
              style={{ background: "transparent", color: "#c0c0d0", border: `1px solid ${BORDER}` }}>
              I already have an account
            </Link>
          </div>
        </div>

        {/* Dashboard preview */}
        <div className="max-w-5xl mx-auto px-6 pb-20">
          <div className="rounded-2xl overflow-hidden border" style={{ borderColor: BORDER, background: CARD }}>
            <div className="flex items-center gap-2 px-4 py-3 border-b" style={{ borderColor: BORDER, background: "#0d0d14" }}>
              <div className="w-3 h-3 rounded-full" style={{ background: "#ef4444" }} />
              <div className="w-3 h-3 rounded-full" style={{ background: "#f59e0b" }} />
              <div className="w-3 h-3 rounded-full" style={{ background: "#22c55e" }} />
              <span className="ml-2 text-xs" style={{ color: MUTE }}>FitCommand · Today Dashboard</span>
            </div>
            <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { l: "Calories", v: "1,840", u: "/ 2,200", c: "#f97316" },
                { l: "Protein", v: "142g", u: "/ 175g", c: BLUE },
                { l: "Workout", v: "68%", u: "done", c: "#22c55e" },
                { l: "Streak", v: "14", u: "days", c: "#f59e0b" },
              ].map((m) => (
                <div key={m.l} className="rounded-xl p-4" style={{ background: CARD2, border: `1px solid ${BORDER}` }}>
                  <div className="text-xs mb-1 uppercase tracking-widest" style={{ color: MUTE }}>{m.l}</div>
                  <div className="text-2xl font-bold" style={{ color: m.c }}>{m.v}</div>
                  <div className="text-xs mt-0.5" style={{ color: MUTE }}>{m.u}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="max-w-6xl mx-auto px-6 py-20">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-black mb-3" style={{ color: INK, letterSpacing: "-0.02em" }}>
            Everything in one place
          </h2>
          <p style={{ color: MUTE }}>No more juggling five apps. FitCommand is your single source of truth.</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {FEATURES.map((f) => (
            <div key={f.label} className="rounded-xl p-5 flex flex-col gap-3"
              style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: f.color + "20" }}>
                <f.icon size={20} style={{ color: f.color }} />
              </div>
              <span className="font-semibold text-sm" style={{ color: INK }}>{f.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="max-w-4xl mx-auto px-6 py-20 text-center">
        <div className="rounded-2xl p-12"
          style={{ background: `linear-gradient(135deg, ${BLUE}15, ${CYAN}10)`, border: `1px solid ${BLUE}30` }}>
          <h2 className="text-4xl font-black mb-4" style={{ color: INK, letterSpacing: "-0.02em" }}>
            Ready to perform?
          </h2>
          <p className="mb-8" style={{ color: MUTE }}>
            Free to use with your own account. Your data stays yours.
          </p>
          <Link href="/signup"
            className="px-8 py-4 rounded-xl font-black text-lg transition-all hover:scale-105 inline-block"
            style={{ background: `linear-gradient(135deg, ${BLUE}, ${CYAN})`, color: "#fff" }}>
            Create Your Account
          </Link>
        </div>
        <p className="text-xs mt-10 max-w-xl mx-auto" style={{ color: MUTE }}>
          FitCommand is a general fitness tracking tool, not medical advice. Calorie and body metrics are estimates.
          Stop exercising if you feel sharp pain, dizziness, or chest pain, and consult a qualified professional
          before starting intense exercise.
        </p>
      </div>
    </div>
  );
}
