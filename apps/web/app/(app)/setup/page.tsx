"use client";

// Profile setup after signup — feeds FitEngine, calculators, and targets.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Btn, Card, Input, PageTitle, PillGroup, Select, C, Disclaimer } from "@/components/ui";
import { getProfile, updateProfile } from "@/lib/data";
import { lbToKg } from "@/lib/calc";
import {
  FITNESS_GOAL_OPTIONS,
  MAX_GOALS_MESSAGE,
  resolvePrimaryGoal,
  toggleGoal,
  validateDisplayName,
} from "@/lib/profile-goals";

export default function SetupPage() {
  const router = useRouter();
  const [units, setUnits] = useState<"imperial" | "metric">("imperial");
  const [displayName, setDisplayName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<"male" | "female">("male");
  const [heightFt, setHeightFt] = useState("");
  const [heightIn, setHeightIn] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [weight, setWeight] = useState("");
  const [activity, setActivity] = useState("moderate");
  const [selectedGoals, setSelectedGoals] = useState<string[]>(["general_fitness"]);
  const [primaryGoal, setPrimaryGoal] = useState("general_fitness");
  const [level, setLevel] = useState("beginner");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getProfile().then((p) => {
      if (!p) return;
      if (p.display_name) setDisplayName(p.display_name);
      if (p.preferred_units) setUnits(p.preferred_units as "imperial" | "metric");
      if (p.age) setAge(String(p.age));
      if (p.gender) setGender(p.gender as "male" | "female");
      const goals = p.fitness_goals?.length ? p.fitness_goals : p.fitness_goal ? [p.fitness_goal] : ["general_fitness"];
      setSelectedGoals(goals);
      setPrimaryGoal(resolvePrimaryGoal(goals, p.primary_fitness_goal) ?? "general_fitness");
      if (p.fitness_level) setLevel(p.fitness_level);
      if (p.activity_level) setActivity(p.activity_level);
    }).catch(() => {});
  }, []);

  const save = async () => {
    setError(null);
    const height_cm = units === "metric"
      ? Number(heightCm)
      : (Number(heightFt) * 12 + Number(heightIn || 0)) * 2.54;
    const weight_kg = units === "metric" ? Number(weight) : lbToKg(Number(weight));
    if (!age || !height_cm || !weight_kg) {
      setError("Please fill in age, height, and weight.");
      return;
    }
    const nameResult = validateDisplayName(displayName);
    if (!nameResult.ok) {
      setError(nameResult.error);
      return;
    }
    const resolvedPrimary = resolvePrimaryGoal(selectedGoals, primaryGoal);
    if (!resolvedPrimary) {
      setError("Choose at least one fitness goal.");
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        display_name: nameResult.value,
        age: Number(age),
        gender,
        height_cm: Math.round(height_cm * 10) / 10,
        weight_kg: Math.round(weight_kg * 10) / 10,
        activity_level: activity,
        fitness_goal: resolvedPrimary,
        fitness_goals: selectedGoals,
        primary_fitness_goal: resolvedPrimary,
        fitness_level: level,
        preferred_units: units,
        muscle_model_gender: gender,
      });
      router.push("/dashboard");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto space-y-5">
      <PageTitle>Set up your profile</PageTitle>
      <p className="text-sm" style={{ color: C.mute }}>
        This powers your calorie targets, fitness metrics, and AI workout plans. You can change it anytime in Settings.
      </p>

      <Card className="space-y-4">
        <PillGroup
          options={[{ label: "Imperial (lbs, ft)", value: "imperial" }, { label: "Metric (kg, cm)", value: "metric" }]}
          value={units} onChange={setUnits}
        />
        <Input label="Display Name" value={displayName} onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Alex Johnson" autoComplete="name" />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Age" type="number" min={13} max={100} value={age} onChange={(e) => setAge(e.target.value)} />
          <Select label="Gender" value={gender} onChange={(e) => setGender(e.target.value as "male" | "female")}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </Select>
        </div>
        {units === "imperial" ? (
          <div className="grid grid-cols-3 gap-3">
            <Input label="Height (ft)" type="number" value={heightFt} onChange={(e) => setHeightFt(e.target.value)} />
            <Input label="(in)" type="number" value={heightIn} onChange={(e) => setHeightIn(e.target.value)} />
            <Input label="Weight (lbs)" type="number" value={weight} onChange={(e) => setWeight(e.target.value)} />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Input label="Height (cm)" type="number" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} />
            <Input label="Weight (kg)" type="number" value={weight} onChange={(e) => setWeight(e.target.value)} />
          </div>
        )}
        <Select label="Activity level" value={activity} onChange={(e) => setActivity(e.target.value)}>
          <option value="sedentary">Sedentary (desk job, little exercise)</option>
          <option value="light">Light (1–3 workouts/week)</option>
          <option value="moderate">Moderate (3–5 workouts/week)</option>
          <option value="active">Active (6–7 workouts/week)</option>
          <option value="very_active">Very active (physical job + training)</option>
        </Select>
        <div>
          <label className="text-xs uppercase tracking-widest block mb-2" style={{ color: C.mute }}>Goals (choose up to 4)</label>
          <div className="flex flex-wrap gap-2">
            {FITNESS_GOAL_OPTIONS.map((g) => {
              const active = selectedGoals.includes(g.value);
              return (
                <button key={g.value} type="button" onClick={() => {
                  const next = toggleGoal(selectedGoals, g.value);
                  if (next.error) setError(MAX_GOALS_MESSAGE);
                  else setError(null);
                  setSelectedGoals(next.goals);
                  setPrimaryGoal(resolvePrimaryGoal(next.goals, primaryGoal) ?? "");
                }} className="px-3 py-1.5 rounded-full text-xs font-semibold transition-colors"
                  style={{
                    background: active ? C.purple + "25" : "rgba(255,255,255,0.05)",
                    color: active ? C.purple : C.mute,
                    border: `1px solid ${active ? C.purple + "55" : C.border}`,
                  }}>
                  {g.label}
                </button>
              );
            })}
          </div>
        </div>
        <Select label="Primary goal" value={primaryGoal} onChange={(e) => setPrimaryGoal(e.target.value)}>
          {selectedGoals.map((g) => (
            <option key={g} value={g}>{FITNESS_GOAL_OPTIONS.find((x) => x.value === g)?.label ?? g}</option>
          ))}
        </Select>
        {selectedGoals.length > 0 && (
          <div className="text-xs" style={{ color: C.mute }}>
            AI plans use your primary goal. Coaching can consider all selected goals.
          </div>
        )}
        <div>
          <label className="text-xs uppercase tracking-widest block mb-2" style={{ color: C.mute }}>Fitness level</label>
          <PillGroup
            options={[
              { label: "Beginner", value: "beginner" },
              { label: "Intermediate", value: "intermediate" },
              { label: "Advanced", value: "advanced" },
            ]}
            value={level} onChange={setLevel}
          />
        </div>
        {error && <p className="text-xs" style={{ color: C.red }}>{error}</p>}
        <Btn variant="gradient" className="w-full" onClick={save} disabled={saving}>
          {saving ? "Saving..." : "Save & Continue"}
        </Btn>
      </Card>

      <Disclaimer>
        Calorie and body metrics are estimates, not medical advice. BMI is a rough screening tool and does not
        measure muscle mass or body composition directly.
      </Disclaimer>
    </div>
  );
}
