"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Btn, Card, Input, C } from "@/components/ui";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await supabaseBrowser().auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    router.push(params.get("next") ?? "/dashboard");
    router.refresh();
  };

  return (
    <Card className="space-y-4 p-6">
      <div>
        <h1 className="text-xl font-black" style={{ color: C.ink }}>Welcome back</h1>
        <p className="text-sm mt-1" style={{ color: C.mute }}>Log in to your command center.</p>
      </div>
      <form onSubmit={submit} className="space-y-3">
        <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com" autoComplete="email" />
        <Input label="Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••" autoComplete="current-password" />
        {error && <p className="text-xs" style={{ color: C.red }}>{error}</p>}
        <Btn type="submit" variant="gradient" className="w-full" disabled={loading}>
          {loading ? "Signing in..." : "Log In"}
        </Btn>
      </form>
      <p className="text-xs text-center" style={{ color: C.mute }}>
        No account?{" "}
        <Link href="/signup" style={{ color: C.blue }}>Sign up</Link>
      </p>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
