"use client";

// FitCommand UI primitives — clean, bright health-app visual language from the Claude design project.

import type { CSSProperties, ElementType, ReactNode } from "react";

export const C = {
  blue: "#2563EB",
  cyan: "#14B8A6",
  green: "#22C55E",
  purple: "#8B5CF6",
  orange: "#F97316",
  amber: "#F59E0B",
  red: "#EF4444",
  card: "#FFFFFF",
  card2: "#F1F4F6",
  border: "#E4E7EB",
  ink: "#111827",
  ink2: "#4B5563",
  mute: "#6B7280",
} as const;

export const cardShadow = "0 1px 3px rgba(16,24,40,0.05)";

export function Card({ children, className = "", style }: {
  children: ReactNode; className?: string; style?: CSSProperties;
}) {
  return (
    <div
      className={`rounded-2xl border p-4 ${className}`}
      style={{ background: C.card, borderColor: C.border, boxShadow: cardShadow, ...style }}
    >
      {children}
    </div>
  );
}

export function MetricCard({ label, value, unit, sub, color = C.blue, icon: Icon }: {
  label: string; value: string | number; unit?: string;
  sub?: string; color?: string; icon?: ElementType;
}) {
  return (
    <Card className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: C.mute }}>{label}</span>
        {Icon && <Icon size={14} style={{ color }} />}
      </div>
      <div className="flex items-end gap-1 mt-1">
        <span className="text-3xl font-extrabold leading-none" style={{ color }}>{value}</span>
        {unit && <span className="text-sm mb-0.5" style={{ color: C.mute }}>{unit}</span>}
      </div>
      {sub && <span className="text-xs" style={{ color: C.mute }}>{sub}</span>}
    </Card>
  );
}

export function ProgressRing({ pct, color = C.blue, size = 72, stroke = 6, children }: {
  pct: number; color?: string; size?: number; stroke?: number; children?: ReactNode;
}) {
  const clamped = Math.max(0, Math.min(100, pct || 0));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#F1F4F6" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={circ} strokeDashoffset={circ - (clamped / 100) * circ} strokeLinecap="round" />
      </svg>
      <div className="absolute flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

export function Bar({ pct, color = C.blue, h = 6 }: { pct: number; color?: string; h?: number }) {
  return (
    <div className="rounded-full w-full" style={{ background: "#F1F4F6", height: h }}>
      <div className="rounded-full transition-all" style={{ width: `${Math.max(0, Math.min(100, pct || 0))}%`, background: color, height: h }} />
    </div>
  );
}

export function MacroBar({ label, val, max, color, unit = "g" }: {
  label: string; val: number; max: number; color: string; unit?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between text-xs">
        <span style={{ color: C.mute }}>{label}</span>
        <span style={{ color: C.ink2 }}>
          {Math.round(val)}{unit} <span style={{ color: "#9CA3AF" }}>/ {Math.round(max)}{unit}</span>
        </span>
      </div>
      <Bar pct={max > 0 ? (val / max) * 100 : 0} color={color} />
    </div>
  );
}

export function Chip({ label, color = C.blue, onClick, active }: {
  label: string; color?: string; onClick?: () => void; active?: boolean;
}) {
  const activeStyle = active === undefined || active;
  return (
    <span
      onClick={onClick}
      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${onClick ? "cursor-pointer" : ""}`}
      style={{
        background: activeStyle ? color + "14" : "#F1F4F6",
        color: activeStyle ? color : C.mute,
      }}
    >
      {label}
    </span>
  );
}

export function Btn({ children, variant = "primary", onClick, className = "", small = false, disabled, type = "button" }: {
  children: ReactNode; variant?: "primary" | "ghost" | "outline" | "danger" | "gradient";
  onClick?: () => void; className?: string; small?: boolean; disabled?: boolean;
  type?: "button" | "submit";
}) {
  const base = `${small ? "px-3 py-1.5 text-xs" : "px-4 py-2.5 text-sm"} rounded-xl font-semibold transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed`;
  const styles: Record<string, CSSProperties> = {
    primary: { background: C.blue, color: "#fff", boxShadow: "0 4px 12px rgba(37,99,235,0.2)" },
    gradient: { background: `linear-gradient(135deg, ${C.blue}, ${C.cyan})`, color: "#fff", boxShadow: "0 4px 12px rgba(37,99,235,0.2)" },
    ghost: { background: "transparent", color: C.ink2 },
    outline: { background: "#fff", color: C.ink, border: `1px solid ${C.border}` },
    danger: { background: "#FEF2F2", color: C.red, border: "1px solid #FECACA" },
  };
  return (
    <button type={type} className={`${base} ${className}`} style={styles[variant]} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  const { label, className = "", ...rest } = props;
  return (
    <div className="flex flex-col gap-1 w-full">
      {label && (
        <label className="text-xs font-semibold uppercase tracking-widest" style={{ color: C.mute }}>{label}</label>
      )}
      <input
        {...rest}
        className={`w-full px-3.5 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-200 ${className}`}
        style={{ background: "#F7F8FA", border: `1px solid ${C.border}`, color: C.ink, ...(rest.style ?? {}) }}
      />
    </div>
  );
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  const { label, className = "", children, ...rest } = props;
  return (
    <div className="flex flex-col gap-1 w-full">
      {label && (
        <label className="text-xs font-semibold uppercase tracking-widest" style={{ color: C.mute }}>{label}</label>
      )}
      <select
        {...rest}
        className={`w-full px-3.5 py-2.5 rounded-xl text-sm outline-none ${className}`}
        style={{ background: "#F7F8FA", border: `1px solid ${C.border}`, color: C.ink }}
      >
        {children}
      </select>
    </div>
  );
}

export function PillGroup<T extends string>({ options, value, onChange, color = C.blue }: {
  options: { label: string; value: T }[]; value: T; onChange: (v: T) => void; color?: string;
}) {
  return (
    <div className="flex gap-2 flex-wrap">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className="px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer"
          style={{
            background: value === o.value ? color + "14" : "#F1F4F6",
            color: value === o.value ? color : C.mute,
            border: `1px solid ${value === o.value ? color + "40" : C.border}`,
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="font-bold" style={{ color: C.ink }}>{children}</h2>
      {action}
    </div>
  );
}

export function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: C.ink }}>{children}</h1>;
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-8 text-sm" style={{ color: C.mute }}>
      <span className="inline-block w-4 h-4 rounded-full border-2 border-t-transparent animate-spin"
        style={{ borderColor: `${C.blue} transparent ${C.blue} ${C.blue}` }} />
      {label ?? "Loading..."}
    </div>
  );
}

export function EmptyState({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <Card className="text-center py-10">
      <div className="font-semibold" style={{ color: C.ink2 }}>{title}</div>
      {sub && <div className="text-sm mt-1" style={{ color: C.mute }}>{sub}</div>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </Card>
  );
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warn" | "error" }) {
  const color = tone === "error" ? C.red : tone === "warn" ? C.amber : C.blue;
  return (
    <div className="rounded-2xl px-4 py-3 text-sm"
      style={{ background: color + "0D", border: `1px solid ${color}30`, color: C.ink2 }}>
      {children}
    </div>
  );
}

export function Disclaimer({ children }: { children: ReactNode }) {
  return (
    <p className="text-xs leading-relaxed" style={{ color: C.mute }}>{children}</p>
  );
}
