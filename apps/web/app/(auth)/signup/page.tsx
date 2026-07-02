"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Btn, Card, Input, C } from "@/components/ui";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { data, error } = await supabaseBrowser().auth.signUp({
      email,
      password,
      options: { data: { display_name: name } },
    });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    if (data.session) {
      router.push("/setup");
      router.refresh();
    } else {
      // email confirmation flow enabled on the project
      setInfo("Check your email to confirm your account, then log in.");
    }
  };

  return (
    <Card className="space-y-4 p-6">
      <div>
        <h1 className="text-xl font-black" style={{ color: C.ink }}>Create your account</h1>
        <p className="text-sm mt-1" style={{ color: C.mute }}>Free. Your data stays yours.</p>
      </div>
      <form onSubmit={submit} className="space-y-3">
        <Input label="Name" required value={name} onChange={(e) => setName(e.target.value)}
          placeholder="Alex Johnson" autoComplete="name" />
        <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com" autoComplete="email" />
        <Input label="Password" type="password" required minLength={8} value={password}
          onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete="new-password" />
        {error && <p className="text-xs" style={{ color: C.red }}>{error}</p>}
        {info && <p className="text-xs" style={{ color: C.green }}>{info}</p>}
        <Btn type="submit" variant="gradient" className="w-full" disabled={loading}>
          {loading ? "Creating account..." : "Sign Up"}
        </Btn>
      </form>
      <p className="text-xs text-center" style={{ color: C.mute }}>
        Already have an account?{" "}
        <Link href="/login" style={{ color: C.blue }}>Log in</Link>
      </p>
    </Card>
  );
}
