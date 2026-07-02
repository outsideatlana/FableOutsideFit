"use client";

// Fitness Profile: BMI/BMR/TDEE/macros/water etc. via /api/fitness/profile
// (Workout & Fitness Calculator API when configured, local formulas otherwise).

import { useEffect, useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { Btn, Card, Chip, MacroBar, Notice, PageTitle, Spinner, Disclaimer, C } from "@/components/ui";
import { deleteStrengthResult, getProfile, getStrengthResults, type ProfileRow, type StrengthResultRow } from "@/lib/data";
import type { FitnessProfile } from "@/lib/types";
import { cmToFtIn, kgToLb } from "@/lib/calc";
import { FITNESS_GOAL_OPTIONS } from "@/lib/profile-goals";
import { formatStrengthResultType, primaryStrengthResultValue } from "@/lib/strength-results";

export default function FitnessProfilePage() {
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [fp, setFp] = useState<FitnessProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [strengthResults, setStrengthResults] = useState<StrengthResultRow[]>([]);

  useEffect(() => {
    void (async () => {
      const [p, savedStrength] = await Promise.all([getProfile(), getStrengthResults()]);
      setProfile(p);
      setStrengthResults(savedStrength);
      try {
        const res = await fetch("/api/fitness/profile");
        const json = await res.json();
        if (json.needsProfile) setNeedsProfile(true);
        else if (json.error) setError(json.error);
        else setFp(json.profile);
      } catch {
        setError("Could not compute your fitness profile right now.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const removeStrengthResult = async (id: string) => {
    if (!confirm("Delete this saved strength result?")) return;
    await deleteStrengthResult(id);
    setStrengthResults((current) => current.filter((row) => row.id !== id));
  };

  if (loading) return <Spinner label="Calculating your metrics..." />;

  if (needsProfile) {
    return (
      <div className="max-w-lg mx-auto space-y-4">
        <PageTitle>Fitness Profile</PageTitle>
        <Notice>Add your age, height, and weight to unlock BMI, BMR, TDEE, macros, and more.</Notice>
        <Link href="/setup"><Btn>Complete profile</Btn></Link>
      </div>
    );
  }

  const imperial = (profile?.preferred_units ?? "imperial") === "imperial";
  const h = profile?.height_cm ? cmToFtIn(Number(profile.height_cm)) : null;
  const weightLbs = profile?.weight_kg ? Math.round(kgToLb(Number(profile.weight_kg))) : null;
  const goals = profile?.fitness_goals?.length ? profile.fitness_goals : profile?.fitness_goal ? [profile.fitness_goal] : [];
  const goalLabel = (goal: string) => FITNESS_GOAL_OPTIONS.find((g) => g.value === goal)?.label ?? goal.replace(/_/g, " ");

  const metrics = fp ? [
    { label: "BMI", value: fp.bmi?.toFixed(1) ?? "—", sub: fp.bmiCategory ?? "", color: C.green },
    { label: "BMR", value: fp.bmr ? Math.round(fp.bmr).toLocaleString() : "—", sub: "kcal/day at rest", color: C.blue },
    { label: "TDEE", value: fp.tdee ? Math.round(fp.tdee).toLocaleString() : "—", sub: "kcal/day total", color: C.cyan },
    { label: "Target Calories", value: fp.targetCalories ? Math.round(fp.targetCalories).toLocaleString() : "—", sub: "for your goal", color: C.orange },
    { label: "Body Fat Est.", value: fp.bodyFatPct ? `${fp.bodyFatPct}%` : "—", sub: fp.bodyFatPct ? "" : "add measurements", color: C.purple },
    { label: "Lean Mass", value: fp.leanBodyMassKg ? `${Math.round(kgToLb(fp.leanBodyMassKg))} lbs` : "—", sub: fp.leanBodyMassKg ? "" : "needs body fat %", color: C.green },
    { label: "Water Target", value: fp.waterTargetMl ? `${Math.round(fp.waterTargetMl / 29.5735)} oz` : "—", sub: "per day", color: C.cyan },
    { label: "FFMI", value: fp.ffmi ? fp.ffmi.toFixed(1) : "—", sub: fp.ffmi ? "fat-free mass index" : "needs body fat %", color: C.blue },
  ] : [];

  return (
    <div className="space-y-6">
      <PageTitle>Fitness Profile</PageTitle>

      <Card className="flex items-center gap-4 flex-wrap">
        <div className="w-14 h-14 rounded-full flex items-center justify-center text-2xl font-black"
          style={{ background: `linear-gradient(135deg, ${C.blue}, ${C.purple})`, color: "#fff" }}>
          {(profile?.display_name ?? "?").slice(0, 1).toUpperCase()}
        </div>
        <div className="flex-1">
          <div className="font-bold" style={{ color: C.ink }}>{profile?.display_name ?? "Athlete"}</div>
          <div className="text-sm" style={{ color: C.mute }}>
            {[
              profile?.age ? `${profile.age} yrs` : null,
              profile?.gender,
              imperial && h ? `${h.ft}'${h.in}"` : profile?.height_cm ? `${profile.height_cm} cm` : null,
              imperial && weightLbs ? `${weightLbs} lbs` : profile?.weight_kg ? `${profile.weight_kg} kg` : null,
            ].filter(Boolean).join(" · ")}
          </div>
          <div className="flex gap-2 mt-1 flex-wrap">
            {profile?.fitness_level && <Chip label={profile.fitness_level} color={C.blue} />}
            {goals.map((goal) => (
              <Chip key={goal} label={`${goalLabel(goal)}${goal === profile?.primary_fitness_goal ? " · primary" : ""}`} color={goal === profile?.primary_fitness_goal ? C.purple : C.cyan} />
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <Link href="/body-measurements"><Btn small variant="outline">Measurements</Btn></Link>
          <Link href="/setup"><Btn small variant="outline">Edit</Btn></Link>
        </div>
      </Card>

      {error && <Notice tone="warn">{error}</Notice>}

      {fp && (
        <>
          {fp.source === "local" && (
            <Notice>
              Computed with built-in formulas (Mifflin-St Jeor et al.). Add a RapidAPI key to use the
              Workout &amp; Fitness Calculator API for extended metrics.
            </Notice>
          )}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {metrics.map((m) => (
              <Card key={m.label} className="text-center">
                <div className="text-2xl font-black mt-1" style={{ color: m.color }}>{m.value}</div>
                <div className="text-xs font-medium mt-0.5" style={{ color: C.ink }}>{m.label}</div>
                <div className="text-xs mt-0.5" style={{ color: C.mute }}>{m.sub}</div>
              </Card>
            ))}
          </div>

          {fp.bmrFormulas && (
            <Card className="space-y-2">
              <div className="font-bold" style={{ color: C.ink }}>BMR formula comparison</div>
              <div className="text-sm space-y-1" style={{ color: C.ink2 }}>
                {Object.entries(fp.bmrFormulas).map(([name, val]) => (
                  <div key={name} className="flex justify-between">
                    <span className="capitalize" style={{ color: C.mute }}>
                      {name.replace(/_/g, " ")}
                      {name === "mifflin_st_jeor" && <Chip label="recommended" color={C.green} />}
                    </span>
                    <span className="font-mono">{Math.round(val)} kcal</span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {fp.macros && fp.targetCalories && (
            <Card className="space-y-4">
              <div className="font-bold" style={{ color: C.ink }}>Daily Targets</div>
              <MacroBar label="Protein" val={fp.macros.protein_g} max={fp.macros.protein_g} color={C.blue} />
              <MacroBar label="Carbs" val={fp.macros.carbs_g} max={fp.macros.carbs_g} color={C.purple} />
              <MacroBar label="Fat" val={fp.macros.fat_g} max={fp.macros.fat_g} color={C.orange} />
              <div className="text-xs" style={{ color: C.mute }}>
                ≈ {Math.round(fp.targetCalories)} kcal/day
                ({fp.macros.protein_g * 4} from protein · {fp.macros.carbs_g * 4} from carbs · {fp.macros.fat_g * 9} from fat)
              </div>
            </Card>
          )}

          {fp.tdeeByActivity && (
            <Card className="space-y-2">
              <div className="font-bold" style={{ color: C.ink }}>TDEE by activity level</div>
              {Object.entries(fp.tdeeByActivity).map(([lvl, val]) => (
                <div key={lvl} className="flex justify-between text-sm">
                  <span className="capitalize" style={{ color: profile?.activity_level === lvl ? C.cyan : C.mute }}>
                    {lvl.replace("_", " ")}{profile?.activity_level === lvl ? " (you)" : ""}
                  </span>
                  <span className="font-mono" style={{ color: C.ink2 }}>{val} kcal</span>
                </div>
              ))}
            </Card>
          )}

          <Card>
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="font-bold" style={{ color: C.ink }}>Saved strength results</div>
              <Link href="/tools"><Btn small variant="outline">Open tools</Btn></Link>
            </div>
            {strengthResults.length === 0 ? (
              <div className="text-sm" style={{ color: C.mute }}>Save calculator results from Strength Tools to keep them here.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {strengthResults.slice(0, 8).map((row) => (
                  <div key={row.id} className="rounded-lg p-3 flex gap-3" style={{ background: C.card2, border: `1px solid ${C.border}` }}>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold" style={{ color: C.ink }}>{formatStrengthResultType(row.result_type)}</div>
                      <div className="text-xs" style={{ color: C.mute }}>
                        {row.exercise_name ?? "Training result"} - {row.is_public ? "public" : "private"}
                      </div>
                      <div className="text-xl font-black mt-1" style={{ color: row.is_public ? C.green : C.blue }}>
                        {primaryStrengthResultValue(row.result_data)}
                      </div>
                    </div>
                    <button type="button" aria-label="Delete strength result" onClick={() => removeStrengthResult(row.id)}>
                      <Trash2 size={15} style={{ color: C.mute }} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}

      <Disclaimer>
        These values are estimates for general fitness tracking, not medical advice. BMI is a rough screening
        tool that doesn&apos;t directly measure muscle mass, body-fat distribution, or athletic build.
      </Disclaimer>
    </div>
  );
}
