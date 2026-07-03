import { Zap } from "lucide-react";
import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-4 py-10"
      style={{ background: "radial-gradient(ellipse 80% 50% at 50% -10%, #2563EB10, transparent), #F7F8FA" }}>
      <Link href="/" className="flex items-center gap-2.5 mb-8">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: "linear-gradient(135deg, #2563EB, #14B8A6)" }}>
          <Zap size={18} color="#fff" />
        </div>
        <span className="font-extrabold text-xl" style={{ color: "#111827", letterSpacing: "-0.01em" }}>FitCommand</span>
      </Link>
      <div className="w-full max-w-sm">{children}</div>
    </div>
  );
}
