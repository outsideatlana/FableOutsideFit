import { Zap } from "lucide-react";
import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-4 py-10"
      style={{ background: "radial-gradient(ellipse 80% 50% at 50% -10%, #3b82f615, transparent), #0a0a0f" }}>
      <Link href="/" className="flex items-center gap-2.5 mb-8">
        <div className="w-9 h-9 rounded-lg flex items-center justify-center"
          style={{ background: "linear-gradient(135deg, #3b82f6, #22d3ee)" }}>
          <Zap size={18} color="#fff" />
        </div>
        <span className="font-black text-xl" style={{ color: "#f0f0f5", letterSpacing: "-0.02em" }}>FitCommand</span>
      </Link>
      <div className="w-full max-w-sm">{children}</div>
    </div>
  );
}
