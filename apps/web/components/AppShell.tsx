"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity, Apple, BookOpen, Brain, Calendar, Dumbbell, Gauge, Heart,
  MoreHorizontal, Ruler, Settings, Shield, TrendingUp, User, X, Zap,
} from "lucide-react";
import { C } from "@/components/ui";
import { getProfile, type ProfileRow } from "@/lib/data";
import { scheduleInAppReminders } from "@/lib/notifications";

const NAV = [
  { href: "/dashboard", label: "Today", icon: Zap },
  { href: "/workout", label: "Workout", icon: Dumbbell },
  { href: "/library", label: "Library", icon: BookOpen },
  { href: "/ai-plan", label: "AI Plan", icon: Brain },
  { href: "/food", label: "Food", icon: Apple },
  { href: "/muscles", label: "Muscles", icon: Activity },
  { href: "/progress", label: "Progress", icon: TrendingUp },
  { href: "/health", label: "Health", icon: Heart },
  { href: "/body-measurements", label: "Body", icon: Ruler },
  { href: "/tools", label: "Tools", icon: Gauge },
  { href: "/calendar", label: "History", icon: Calendar },
  { href: "/profile", label: "Profile", icon: User },
  { href: "/privacy", label: "Privacy", icon: Shield },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profile, setProfile] = useState<ProfileRow | null>(null);

  useEffect(() => {
    getProfile().then(setProfile).catch(() => {});
    const cancel = scheduleInAppReminders();
    return cancel;
  }, []);

  const active = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <div className="flex h-dvh overflow-hidden" style={{ background: "#F7F8FA" }}>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-52 shrink-0 h-full overflow-y-auto"
        style={{ background: "#FFFFFF", borderRight: `1px solid ${C.border}` }}>
        <div className="px-5 py-5 border-b" style={{ borderColor: C.border }}>
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: `linear-gradient(135deg, ${C.blue}, ${C.cyan})` }}>
              <Zap size={16} color="#fff" />
            </div>
            <span className="font-extrabold text-base" style={{ color: C.ink, letterSpacing: "-0.01em" }}>FitCommand</span>
          </Link>
        </div>
        <nav className="flex-1 py-3">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-all"
              style={{
                background: active(item.href) ? "#EFF6FF" : "transparent",
                color: active(item.href) ? C.blue : C.mute,
                borderLeft: active(item.href) ? `3px solid ${C.blue}` : "3px solid transparent",
              }}>
              <item.icon size={16} />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="px-4 py-4 border-t" style={{ borderColor: C.border }}>
          <Link href="/profile" className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
              style={{ background: `linear-gradient(135deg, ${C.blue}, ${C.purple})`, color: "#fff" }}>
              {(profile?.display_name ?? profile?.email ?? "?").slice(0, 1).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold truncate" style={{ color: C.ink }}>
                {profile?.display_name ?? "Athlete"}
              </div>
              <div className="text-xs truncate" style={{ color: C.mute }}>{profile?.email}</div>
            </div>
          </Link>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-4 py-3"
        style={{ background: "rgba(255,255,255,0.92)", backdropFilter: "blur(12px)", borderBottom: `1px solid ${C.border}` }}>
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md flex items-center justify-center"
            style={{ background: `linear-gradient(135deg, ${C.blue}, ${C.cyan})` }}>
            <Zap size={12} color="#fff" />
          </div>
          <span className="font-extrabold text-sm" style={{ color: C.ink }}>FitCommand</span>
        </Link>
        <button onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">
          {menuOpen ? <X size={20} color={C.ink} /> : <MoreHorizontal size={20} color={C.ink} />}
        </button>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="md:hidden fixed inset-0 z-30 pt-14 overflow-y-auto"
          style={{ background: "rgba(255,255,255,0.98)" }}
          onClick={() => setMenuOpen(false)}>
          <div className="py-4">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href}
                onClick={() => setMenuOpen(false)}
                className="w-full flex items-center gap-3 px-5 py-3 text-sm font-medium"
                style={{ color: active(item.href) ? C.blue : C.ink2 }}>
                <item.icon size={16} />
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}

      <main className="flex-1 overflow-y-auto pt-14 md:pt-0">
        <div className="p-5 md:p-8 max-w-6xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
