"use client";

// Daily health log: weight, resting HR, sleep, water, steps, mood/energy/
// soreness sliders, and notes — upserted per (user, date).

import { useEffect, useState } from "react";
import Link from "next/link";
import { Droplets, Footprints, Heart, Moon, Ruler, Save, User } from "lucide-react";
import { Btn, Card, PageTitle, Spinner, Notice, C } from "@/components/ui";
import { getHealthLog, getProfile, upsertHealthLog } from "@/lib/data";
import { prettyDate, todayStr } from "@/lib/dates";
import { kgToLb, lbToKg } from "@/lib/calc";

export default function HealthPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [units, setUnits] = useState("imperial");

  const [weight, setWeight] = useState("");
  const [heartRate, setHeartRate] = useState("");
  const [sleep, setSleep] = useState("");
  const [waterOz, setWaterOz] = useState("");
  const [steps, setSteps] = useState("");
  const [mood, setMood] = useState(3);
  const [energy, setEnergy] = useState(3);
  const [soreness, setSoreness] = useState(2);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    void (async () => {
      const [log, profile] = await Promise.all([getHealthLog(), getProfile()]);
      if (profile?.preferred_units) setUnits(profile.preferred_units);
      const imperial = (profile?.preferred_units ?? "imperial") === "imperial";
      if (log) {
        if (log.weight_kg) setWeight(String(Math.round((imperial ? kgToLb(Number(log.weight_kg)) : Number(log.weight_kg)) * 10) / 10));
        if (log.resting_heart_rate) setHeartRate(String(log.resting_heart_rate));
        if (log.sleep_hours) setSleep(String(log.sleep_hours));
        if (log.water_ml) setWaterOz(String(Math.round(Number(log.water_ml) / 29.5735)));
        if (log.steps) setSteps(String(log.steps));
        if (log.mood) setMood(Number(log.mood));
        if (log.energy_level) setEnergy(log.energy_level);
        if (log.soreness_level) setSoreness(log.soreness_level);
        if (log.notes) setNotes(log.notes);
      }
      setLoading(false);
    })();
  }, []);

  const save = async () => {
    setSaving(true);
    const imperial = units === "imperial";
    await upsertHealthLog(todayStr(), {
      weight_kg: weight ? Math.round((imperial ? lbToKg(Number(weight)) : Number(weight)) * 10) / 10 : null,
      resting_heart_rate: heartRate ? Number(heartRate) : null,
      sleep_hours: sleep ? Number(sleep) : null,
      water_ml: waterOz ? Math.round(Number(waterOz) * 29.5735) : null,
      steps: steps ? Number(steps) : null,
      mood: String(mood),
      energy_level: energy,
      soreness_level: soreness,
      notes: notes || null,
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (loading) return <Spinner label="Loading health log..." />;

  const imperial = units === "imperial";
  const fields = [
    { label: `Body Weight (${imperial ? "lbs" : "kg"})`, value: weight, set: setWeight, unit: imperial ? "lbs" : "kg", color: C.blue, icon: User },
    { label: "Resting Heart Rate", value: heartRate, set: setHeartRate, unit: "bpm", color: C.red, icon: Heart },
    { label: "Sleep", value: sleep, set: setSleep, unit: "hrs", color: C.purple, icon: Moon },
    { label: "Water Intake", value: waterOz, set: setWaterOz, unit: "oz", color: C.cyan, icon: Droplets },
    { label: "Steps", value: steps, set: setSteps, unit: "steps", color: C.green, icon: Footprints },
  ];

  const sliders = [
    { label: "Mood", value: mood, set: setMood, color: C.amber },
    { label: "Energy", value: energy, set: setEnergy, color: C.green },
    { label: "Soreness", value: soreness, set: setSoreness, color: C.orange },
  ];

  return (
    <div className="max-w-lg mx-auto space-y-5">
      <PageTitle>Health Log</PageTitle>
      <div className="text-xs" style={{ color: C.mute }}>{prettyDate()}</div>

      <Link href="/body-measurements">
        <Card className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: C.cyan + "20" }}>
            <Ruler size={16} style={{ color: C.cyan }} />
          </div>
          <div>
            <div className="text-sm font-semibold" style={{ color: C.ink }}>Body measurements</div>
            <div className="text-xs" style={{ color: C.mute }}>Tape measurements, body fat estimate, and trends</div>
          </div>
        </Card>
      </Link>

      {soreness >= 4 && (
        <Notice tone="warn">
          Soreness is high — consider lighter work or a rest day today.
        </Notice>
      )}

      {fields.map((f) => (
        <Card key={f.label} className="flex items-center gap-4">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: f.color + "20" }}>
            <f.icon size={16} style={{ color: f.color }} />
          </div>
          <div className="flex-1">
            <div className="text-xs mb-1" style={{ color: C.mute }}>{f.label}</div>
            <input value={f.value} onChange={(e) => f.set(e.target.value)} type="number" inputMode="decimal"
              className="w-full bg-transparent text-lg font-bold outline-none"
              style={{ color: f.color }} placeholder="—" />
          </div>
          <span className="text-xs" style={{ color: C.mute }}>{f.unit}</span>
        </Card>
      ))}

      {sliders.map((f) => (
        <Card key={f.label}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold" style={{ color: C.ink }}>{f.label}</span>
            <span className="text-lg font-black" style={{ color: f.color }}>{f.value} / 5</span>
          </div>
          <input type="range" min={1} max={5} value={f.value}
            onChange={(e) => f.set(Number(e.target.value))} className="w-full"
            style={{ accentColor: f.color }} />
        </Card>
      ))}

      <Card>
        <div className="text-xs mb-2" style={{ color: C.mute }}>Notes</div>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)}
          placeholder="How are you feeling today? Any observations..."
          rows={3}
          className="w-full bg-transparent text-sm outline-none resize-none"
          style={{ color: C.ink2 }} />
      </Card>

      <Btn variant="gradient" className="w-full" onClick={save} disabled={saving}>
        <Save size={14} /> {saved ? "Saved ✓" : saving ? "Saving..." : "Save Health Log"}
      </Btn>
    </div>
  );
}
