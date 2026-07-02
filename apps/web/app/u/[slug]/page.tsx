import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

const C = {
  blue: "#3b82f6",
  cyan: "#22d3ee",
  green: "#22c55e",
  purple: "#a855f7",
  amber: "#f59e0b",
  card: "#13131a",
  card2: "#1a1a24",
  border: "rgba(255,255,255,0.07)",
  ink: "#f0f0f5",
  ink2: "#c0c0d0",
  mute: "#6b6b80",
};

interface PublicProfile {
  user_id: string;
  slug: string;
  display_name: string;
  bio: string | null;
  is_public: boolean;
  show_goals: boolean;
  show_streak: boolean;
  show_total_workouts: boolean;
  show_total_reps: boolean;
  show_distance: boolean;
  show_strength_results: boolean;
  show_body_fat_result: boolean;
  show_achievements: boolean;
}

interface StrengthResult {
  id: string;
  result_type: string;
  exercise_name: string | null;
  result_data: Record<string, unknown>;
  created_at: string;
}

interface BodyFatResult {
  id: string;
  date: string;
  formula: string;
  body_fat_pct: number | string | null;
}

function formatResultType(type: string) {
  return type.replace(/_/g, " ");
}

function formatValue(value: unknown) {
  if (value == null) return null;
  if (typeof value === "number") return Math.round(value * 10) / 10;
  if (typeof value === "string") return value;
  return null;
}

export default async function PublicProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supa = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  const { data: publicProfile } = await supa
    .from("public_profiles")
    .select("*")
    .eq("slug", slug)
    .eq("is_public", true)
    .maybeSingle();

  if (!publicProfile) notFound();
  const profile = publicProfile as PublicProfile;

  const [{ data: strengthRows }, { data: bodyFatRows }] = await Promise.all([
    profile.show_strength_results
      ? supa.from("strength_results")
        .select("id,result_type,exercise_name,result_data,created_at")
        .eq("user_id", profile.user_id)
        .eq("is_public", true)
        .order("created_at", { ascending: false })
        .limit(6)
      : Promise.resolve({ data: [] }),
    profile.show_body_fat_result
      ? supa.from("body_fat_results")
        .select("id,date,formula,body_fat_pct")
        .eq("user_id", profile.user_id)
        .eq("is_public", true)
        .order("date", { ascending: false })
        .limit(1)
      : Promise.resolve({ data: [] }),
  ]);

  const strengthResults = (strengthRows ?? []) as StrengthResult[];
  const bodyFatResults = (bodyFatRows ?? []) as BodyFatResult[];

  return (
    <main className="min-h-screen px-5 py-8" style={{ background: "#0a0a0f", color: C.ink }}>
      <div className="max-w-3xl mx-auto space-y-6">
        <Link href="/" className="text-xs font-semibold" style={{ color: C.cyan }}>FitCommand</Link>

        <section className="rounded-xl border p-6" style={{ background: C.card, borderColor: C.border }}>
          <div className="w-16 h-16 rounded-full flex items-center justify-center text-3xl font-black mb-4"
            style={{ background: `linear-gradient(135deg, ${C.blue}, ${C.purple})`, color: "#fff" }}>
            {profile.display_name.slice(0, 1).toUpperCase()}
          </div>
          <h1 className="text-3xl font-black">{profile.display_name}</h1>
          {profile.bio && <p className="mt-3 text-sm leading-relaxed" style={{ color: C.ink2 }}>{profile.bio}</p>}
          <div className="mt-4 text-xs" style={{ color: C.mute }}>@{profile.slug}</div>
        </section>

        {(profile.show_goals || profile.show_streak || profile.show_total_workouts || profile.show_total_reps || profile.show_distance || profile.show_achievements) && (
          <section className="rounded-xl border p-5" style={{ background: C.card, borderColor: C.border }}>
            <h2 className="font-bold mb-3">Shared highlights</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {profile.show_goals && <Highlight label="Goals" value="Visible" color={C.cyan} />}
              {profile.show_streak && <Highlight label="Streak" value="Private aggregate" color={C.amber} />}
              {profile.show_total_workouts && <Highlight label="Workouts" value="Private aggregate" color={C.green} />}
              {profile.show_total_reps && <Highlight label="Total reps" value="Private aggregate" color={C.purple} />}
              {profile.show_distance && <Highlight label="Distance" value="Private aggregate" color={C.blue} />}
              {profile.show_achievements && <Highlight label="Achievements" value="Coming soon" color={C.green} />}
            </div>
            <p className="text-xs mt-3" style={{ color: C.mute }}>
              Some aggregate fields are enabled here but stay private until FitCommand adds a dedicated public summary view.
            </p>
          </section>
        )}

        {profile.show_body_fat_result && bodyFatResults.length > 0 && (
          <section className="rounded-xl border p-5" style={{ background: C.card, borderColor: C.border }}>
            <h2 className="font-bold mb-3">Public body fat result</h2>
            {bodyFatResults.map((row) => (
              <div key={row.id} className="rounded-lg p-4" style={{ background: C.card2 }}>
                <div className="text-4xl font-black" style={{ color: C.purple }}>{row.body_fat_pct}%</div>
                <div className="text-xs mt-1" style={{ color: C.mute }}>{row.formula.replace(/_/g, " ")} - {row.date}</div>
              </div>
            ))}
          </section>
        )}

        {profile.show_strength_results && strengthResults.length > 0 && (
          <section className="rounded-xl border p-5" style={{ background: C.card, borderColor: C.border }}>
            <h2 className="font-bold mb-3">Public strength results</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {strengthResults.map((row) => {
                const value = formatValue(row.result_data.average)
                  ?? formatValue(row.result_data.wilks)
                  ?? formatValue(row.result_data.dots)
                  ?? formatValue(row.result_data.paceFormatted)
                  ?? "Saved";
                return (
                  <div key={row.id} className="rounded-lg p-4" style={{ background: C.card2 }}>
                    <div className="text-sm font-semibold capitalize" style={{ color: C.ink }}>{formatResultType(row.result_type)}</div>
                    {row.exercise_name && <div className="text-xs" style={{ color: C.mute }}>{row.exercise_name}</div>}
                    <div className="text-2xl font-black mt-2" style={{ color: C.green }}>{String(value)}</div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

function Highlight({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-lg p-3" style={{ background: C.card2, border: `1px solid ${C.border}` }}>
      <div className="text-xs" style={{ color: C.mute }}>{label}</div>
      <div className="text-sm font-bold mt-1" style={{ color }}>{value}</div>
    </div>
  );
}
