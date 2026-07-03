import Link from "next/link";
import {
  Activity, Apple, Bell, Brain, Dumbbell, Heart, RotateCcw, TrendingUp, Zap,
} from "lucide-react";

// Landing page — server component, honest copy (no fabricated stats).
const BLUE = "#2563EB", TEAL = "#14B8A6";
const BORDER = "#E4E7EB", INK = "#111827", INK2 = "#4B5563", MUTE = "#6B7280";

const FEATURES = [
  { icon: Dumbbell, label: "Guided Workouts", color: BLUE, tint: "#EFF6FF" },
  { icon: RotateCcw, label: "Manual Rep Counter", color: TEAL, tint: "#F0FDFA" },
  { icon: Brain, label: "AI Workout Plans", color: "#8B5CF6", tint: "#F5F3FF" },
  { icon: Apple, label: "Food & Macro Tracking", color: "#22C55E", tint: "#F0FDF4" },
  { icon: Activity, label: "Muscle Activation Maps", color: "#F97316", tint: "#FFF7ED" },
  { icon: TrendingUp, label: "Progress Analytics", color: "#F59E0B", tint: "#FFFBEB" },
  { icon: Heart, label: "Health Metrics", color: "#EF4444", tint: "#FEF2F2" },
  { icon: Bell, label: "Smart Reminders", color: TEAL, tint: "#F0FDFA" },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh" style={{ background: "#F7F8FA" }}>
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4"
        style={{ background: "rgba(247,248,250,0.9)", backdropFilter: "blur(12px)", borderBottom: `1px solid ${BORDER}` }}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: `linear-gradient(135deg, ${BLUE}, ${TEAL})` }}>
            <Zap size={14} color="#fff" />
          </div>
          <span className="font-extrabold" style={{ color: INK, letterSpacing: "-0.01em" }}>FitCommand</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm" style={{ color: INK2 }}>Log in</Link>
          <Link href="/signup" className="px-4 py-2 rounded-xl text-xs font-semibold"
            style={{ background: BLUE, color: "#fff" }}>
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <div className="relative overflow-hidden pt-16">
        <div className="absolute inset-0"
          style={{ background: "radial-gradient(ellipse 80% 50% at 50% -10%, #2563EB10, transparent)" }} />
        <div className="max-w-4xl mx-auto px-6 pt-20 pb-16 text-center relative">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold mb-7"
            style={{ background: "#EFF6FF", color: BLUE }}>
            <Zap size={12} /> Workouts · Nutrition · Progress — all in one place
          </div>
          <h1 className="text-5xl md:text-6xl font-extrabold leading-[1.08] tracking-tight mb-5"
            style={{ color: INK, letterSpacing: "-0.02em" }}>
            Build a healthier routine,<br />one day at a time.
          </h1>
          <p className="text-lg leading-relaxed max-w-2xl mx-auto mb-10" style={{ color: INK2 }}>
            Track workouts, count reps, log meals, visualize progress, and stay consistent
            with a fitness app built around your daily habits.
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <Link href="/signup"
              className="px-7 py-3.5 rounded-2xl font-bold text-base transition-all hover:-translate-y-0.5 inline-block"
              style={{ background: BLUE, color: "#fff", boxShadow: "0 8px 20px rgba(37,99,235,0.25)" }}>
              Start Tracking →
            </Link>
            <Link href="/login"
              className="px-7 py-3.5 rounded-2xl font-bold text-base inline-block"
              style={{ background: "#fff", color: INK, border: `1px solid ${BORDER}` }}>
              I already have an account
            </Link>
          </div>
        </div>

        {/* Dashboard preview */}
        <div className="max-w-5xl mx-auto px-6 pb-24">
          <div className="rounded-3xl overflow-hidden border"
            style={{ borderColor: BORDER, background: "#fff", boxShadow: "0 20px 60px rgba(16,24,40,0.08)" }}>
            <div className="flex items-center gap-2 px-5 py-4 border-b" style={{ borderColor: BORDER, background: "#F1F4F6" }}>
              <div className="w-3 h-3 rounded-full" style={{ background: "#EF4444" }} />
              <div className="w-3 h-3 rounded-full" style={{ background: "#F59E0B" }} />
              <div className="w-3 h-3 rounded-full" style={{ background: "#22C55E" }} />
              <span className="ml-2 text-xs" style={{ color: MUTE }}>FitCommand · Today</span>
            </div>
            <div className="p-7 grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { l: "Calories", v: "1,840", u: "/ 2,200 kcal", c: "#F97316" },
                { l: "Protein", v: "142g", u: "/ 175g", c: BLUE },
                { l: "Workout", v: "68%", u: "done today", c: "#22C55E" },
                { l: "Streak", v: "14", u: "days", c: "#F59E0B" },
              ].map((m) => (
                <div key={m.l} className="rounded-2xl p-4" style={{ background: "#F7F8FA", border: `1px solid ${BORDER}` }}>
                  <div className="text-[11px] font-semibold mb-1.5 uppercase tracking-wider" style={{ color: MUTE }}>{m.l}</div>
                  <div className="text-2xl font-extrabold" style={{ color: m.c }}>{m.v}</div>
                  <div className="text-xs mt-0.5" style={{ color: MUTE }}>{m.u}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Features */}
      <div style={{ background: "#fff", borderTop: `1px solid ${BORDER}`, borderBottom: `1px solid ${BORDER}` }}>
        <div className="max-w-6xl mx-auto px-6 py-24">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-extrabold mb-3 tracking-tight" style={{ color: INK }}>
              Everything you need to stay consistent
            </h2>
            <p style={{ color: MUTE }}>No more juggling five apps — FitCommand is your single source of truth.</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {FEATURES.map((f) => (
              <div key={f.label} className="rounded-2xl p-5 flex flex-col gap-3.5"
                style={{ background: "#fff", border: `1px solid ${BORDER}`, boxShadow: "0 1px 2px rgba(16,24,40,0.04)" }}>
                <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: f.tint }}>
                  <f.icon size={20} style={{ color: f.color }} />
                </div>
                <span className="font-bold text-sm" style={{ color: INK }}>{f.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="max-w-4xl mx-auto px-6 py-24 text-center">
        <div className="rounded-3xl px-10 py-16"
          style={{ background: "linear-gradient(135deg, #EFF6FF, #F0FDFA)", border: `1px solid ${BORDER}` }}>
          <h2 className="text-3xl md:text-4xl font-extrabold mb-4 tracking-tight" style={{ color: INK }}>
            Ready to build the habit?
          </h2>
          <p className="mb-8" style={{ color: INK2 }}>
            Free to use with your own account. Your data stays yours.
          </p>
          <Link href="/signup"
            className="px-8 py-4 rounded-2xl font-bold text-lg transition-all hover:-translate-y-0.5 inline-block"
            style={{ background: BLUE, color: "#fff", boxShadow: "0 8px 24px rgba(37,99,235,0.28)" }}>
            Start Free Today
          </Link>
        </div>
        <p className="text-xs mt-10 max-w-xl mx-auto leading-relaxed" style={{ color: MUTE }}>
          FitCommand is a general fitness tracking tool, not medical advice. Calorie and body metrics are estimates.
          Stop exercising if you feel sharp pain, dizziness, or chest pain, and consult a qualified professional
          before starting intense exercise.
        </p>
      </div>
    </div>
  );
}
