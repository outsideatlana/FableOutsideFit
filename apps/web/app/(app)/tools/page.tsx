"use client";

// Strength tools: 1RM, strength score (Wilks/DOTS), heart-rate zones, pace.
// Calculations run through /api/fitness/* (API-backed where configured,
// local formulas otherwise).

import { useState } from "react";
import { Gauge, Heart, Timer, Trophy } from "lucide-react";
import { Btn, Card, Bar, Input, PageTitle, PillGroup, Select, Disclaimer, C } from "@/components/ui";
import { saveStrengthResult } from "@/lib/data";

export default function ToolsPage() {
  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <PageTitle>Strength Tools</PageTitle>
      <OneRepMax />
      <StrengthScore />
      <HrZones />
      <Pace />
      <Disclaimer>
        All values are estimates for training guidance, not medical advice. Consult a qualified professional
        before attempting maximal lifts or intense exercise.
      </Disclaimer>
    </div>
  );
}

function SaveResultButton({ resultType, exerciseName, inputData, resultData }: {
  resultType: "one_rep_max" | "strength_score" | "heart_rate_zones" | "pace";
  exerciseName?: string;
  inputData: Record<string, unknown>;
  resultData: Record<string, unknown>;
}) {
  const [isPublic, setIsPublic] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await saveStrengthResult({
        result_type: resultType,
        exercise_name: exerciseName ?? null,
        input_data: inputData,
        result_data: resultData,
        is_public: isPublic,
      });
      setMessage("Result saved.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save result.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex items-center gap-3 flex-wrap border-t pt-3" style={{ borderColor: C.border }}>
      <label className="flex items-center gap-2 text-xs" style={{ color: C.mute }}>
        <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
        Show on public profile
      </label>
      <Btn small onClick={save} disabled={saving}>{saving ? "Saving..." : "Save Result"}</Btn>
      {message && <span className="text-xs" style={{ color: message.includes("saved") ? C.green : C.amber }}>{message}</span>}
    </div>
  );
}

function OneRepMax() {
  const [weight, setWeight] = useState("225");
  const [reps, setReps] = useState("8");
  const [result, setResult] = useState<{ average: number; formulas: Record<string, number>; percentages: { pct: number; weight: number }[] } | null>(null);
  const [loading, setLoading] = useState(false);

  const run = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/fitness/one-rep-max?weight=${weight}&reps=${reps}`);
      const json = await res.json();
      if (!json.error) setResult(json);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-2">
        <Gauge size={16} style={{ color: C.blue }} />
        <span className="font-bold" style={{ color: C.ink }}>One-Rep Max Calculator</span>
      </div>
      <div className="grid grid-cols-3 gap-3 items-end">
        <Input label="Weight lifted (lbs)" type="number" value={weight} onChange={(e) => setWeight(e.target.value)} />
        <Input label="Reps performed" type="number" value={reps} onChange={(e) => setReps(e.target.value)} />
        <Btn onClick={run} disabled={loading}>{loading ? "..." : "Calculate"}</Btn>
      </div>
      {result && (
        <>
          <div className="p-4 rounded-xl text-center" style={{ background: C.blue + "15", border: `1px solid ${C.blue}30` }}>
            <div className="text-xs uppercase tracking-widest mb-1" style={{ color: C.blue }}>Estimated 1RM (average)</div>
            <div className="text-5xl font-black" style={{ color: C.blue }}>
              {Math.round(result.average)} <span className="text-lg">lbs</span>
            </div>
            <div className="text-xs mt-2" style={{ color: C.mute }}>
              {Object.entries(result.formulas)
                .filter(([, v]) => typeof v === "number")
                .map(([k, v]) => `${k}: ${Math.round(Number(v))}`)
                .join(" · ")}
            </div>
          </div>
          <div className="rounded-xl overflow-hidden border" style={{ borderColor: C.border }}>
            <div className="grid grid-cols-3 text-xs font-semibold py-2 px-3" style={{ background: C.card2, color: C.mute }}>
              <span>%</span><span className="text-center">Weight</span><span className="text-right">Typical reps</span>
            </div>
            {result.percentages.map((row) => (
              <div key={row.pct} className="grid grid-cols-3 text-sm py-2 px-3 border-t" style={{ borderColor: C.border }}>
                <span style={{ color: C.mute }}>{row.pct}%</span>
                <span className="text-center font-mono font-semibold" style={{ color: row.pct === 100 ? C.blue : C.ink2 }}>
                  {row.weight} lbs
                </span>
                <span className="text-right" style={{ color: C.mute }}>
                  {row.pct >= 95 ? "1–2" : row.pct >= 85 ? "3–5" : row.pct >= 75 ? "6–10" : "12+"}
                </span>
              </div>
            ))}
          </div>
          <SaveResultButton
            resultType="one_rep_max"
            exerciseName="One-rep max"
            inputData={{ weight_lbs: Number(weight), reps: Number(reps) }}
            resultData={result as unknown as Record<string, unknown>}
          />
        </>
      )}
    </Card>
  );
}

function StrengthScore() {
  const [bodyWeight, setBodyWeight] = useState("180");
  const [gender, setGender] = useState("male");
  const [squat, setSquat] = useState("");
  const [bench, setBench] = useState("");
  const [deadlift, setDeadlift] = useState("");
  const [result, setResult] = useState<{ wilks: number; dots: number; level: string; totalKg: number } | null>(null);

  const run = async () => {
    const params = new URLSearchParams({ body_weight: bodyWeight, gender, units: "lb" });
    if (squat) params.set("squat", squat);
    if (bench) params.set("bench", bench);
    if (deadlift) params.set("deadlift", deadlift);
    const res = await fetch(`/api/fitness/strength-score?${params}`);
    const json = await res.json();
    if (!json.error) setResult(json);
  };

  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-2">
        <Trophy size={16} style={{ color: C.amber }} />
        <span className="font-bold" style={{ color: C.ink }}>Strength Score</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Body weight (lbs)" type="number" value={bodyWeight} onChange={(e) => setBodyWeight(e.target.value)} />
        <Select label="Gender" value={gender} onChange={(e) => setGender(e.target.value)}>
          <option value="male">Male</option>
          <option value="female">Female</option>
        </Select>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Input label="Squat (lbs)" type="number" value={squat} onChange={(e) => setSquat(e.target.value)} />
        <Input label="Bench (lbs)" type="number" value={bench} onChange={(e) => setBench(e.target.value)} />
        <Input label="Deadlift (lbs)" type="number" value={deadlift} onChange={(e) => setDeadlift(e.target.value)} />
      </div>
      <Btn onClick={run}>Calculate</Btn>
      {result && (
        <>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-xl" style={{ background: C.amber + "12", border: `1px solid ${C.amber}30` }}>
              <div className="text-2xl font-black" style={{ color: C.amber }}>{result.wilks}</div>
              <div className="text-xs" style={{ color: C.mute }}>Wilks</div>
            </div>
            <div className="p-3 rounded-xl" style={{ background: C.purple + "12", border: `1px solid ${C.purple}30` }}>
              <div className="text-2xl font-black" style={{ color: C.purple }}>{result.dots}</div>
              <div className="text-xs" style={{ color: C.mute }}>DOTS</div>
            </div>
            <div className="p-3 rounded-xl" style={{ background: C.green + "12", border: `1px solid ${C.green}30` }}>
              <div className="text-2xl font-black" style={{ color: C.green }}>{result.level}</div>
              <div className="text-xs" style={{ color: C.mute }}>Level</div>
            </div>
          </div>
          <SaveResultButton
            resultType="strength_score"
            exerciseName="Strength score"
            inputData={{ body_weight_lbs: Number(bodyWeight), gender, squat_lbs: Number(squat) || null, bench_lbs: Number(bench) || null, deadlift_lbs: Number(deadlift) || null }}
            resultData={result as unknown as Record<string, unknown>}
          />
        </>
      )}
    </Card>
  );
}

function HrZones() {
  const [age, setAge] = useState("28");
  const [restingHr, setRestingHr] = useState("");
  const [zones, setZones] = useState<{ maxHr: number; method: string; zones: { zone: string; label: string; from: number; to: number }[] } | null>(null);

  const run = async () => {
    const params = new URLSearchParams({ age });
    if (restingHr) params.set("resting_hr", restingHr);
    const res = await fetch(`/api/fitness/heart-rate-zones?${params}`);
    const json = await res.json();
    if (!json.error) setZones(json);
  };

  const zoneColors = [C.cyan, C.green, C.amber, C.orange, C.red];

  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-2">
        <Heart size={16} style={{ color: C.red }} />
        <span className="font-bold" style={{ color: C.ink }}>Heart Rate Zones</span>
        {zones && <span className="ml-auto text-xs" style={{ color: C.mute }}>Max HR: {zones.maxHr} ({zones.method === "karvonen" ? "Karvonen" : "% of max"})</span>}
      </div>
      <div className="grid grid-cols-3 gap-3 items-end">
        <Input label="Age" type="number" value={age} onChange={(e) => setAge(e.target.value)} />
        <Input label="Resting HR (optional)" type="number" value={restingHr} onChange={(e) => setRestingHr(e.target.value)} />
        <Btn onClick={run}>Calculate</Btn>
      </div>
      {zones && zones.zones.map((z, i) => (
        <div key={z.zone} className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0"
            style={{ background: zoneColors[i] + "25", color: zoneColors[i] }}>{z.zone}</div>
          <div className="flex-1">
            <div className="flex justify-between text-xs mb-1">
              <span style={{ color: C.ink2 }}>{z.label}</span>
              <span className="font-mono" style={{ color: zoneColors[i] }}>{z.from}–{z.to} bpm</span>
            </div>
            <Bar pct={20 + i * 19} color={zoneColors[i]} />
          </div>
        </div>
      ))}
      {zones && (
        <SaveResultButton
          resultType="heart_rate_zones"
          exerciseName="Heart rate zones"
          inputData={{ age: Number(age), resting_hr: Number(restingHr) || null }}
          resultData={zones as unknown as Record<string, unknown>}
        />
      )}
    </Card>
  );
}

function Pace() {
  const [distance, setDistance] = useState("3.1");
  const [time, setTime] = useState("30");
  const [unit, setUnit] = useState<"mi" | "km">("mi");
  const [result, setResult] = useState<{ paceFormatted: string; speedFormatted: string; estimatedRaces: { name: string; formatted: string }[] } | null>(null);

  const run = async () => {
    const res = await fetch(`/api/fitness/pace?distance=${distance}&seconds=${Number(time) * 60}&unit=${unit}`);
    const json = await res.json();
    if (!json.error) setResult(json);
  };

  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-2">
        <Timer size={16} style={{ color: C.cyan }} />
        <span className="font-bold" style={{ color: C.ink }}>Pace Calculator</span>
      </div>
      <div className="grid grid-cols-4 gap-3 items-end">
        <Input label={`Distance (${unit})`} type="number" value={distance} onChange={(e) => setDistance(e.target.value)} />
        <Input label="Time (min)" type="number" value={time} onChange={(e) => setTime(e.target.value)} />
        <div>
          <PillGroup options={[{ label: "mi", value: "mi" }, { label: "km", value: "km" }]}
            value={unit} onChange={setUnit} />
        </div>
        <Btn onClick={run}>Calculate</Btn>
      </div>
      {result && (
        <>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-3 rounded-xl" style={{ background: C.cyan + "12", border: `1px solid ${C.cyan}30` }}>
              <div className="text-2xl font-black" style={{ color: C.cyan }}>{result.paceFormatted}</div>
              <div className="text-xs" style={{ color: C.mute }}>pace</div>
            </div>
            <div className="p-3 rounded-xl" style={{ background: C.green + "12", border: `1px solid ${C.green}30` }}>
              <div className="text-2xl font-black" style={{ color: C.green }}>{result.speedFormatted}</div>
              <div className="text-xs" style={{ color: C.mute }}>speed</div>
            </div>
          </div>
          <div className="flex justify-between text-sm flex-wrap gap-2">
            {result.estimatedRaces.map((r) => (
              <div key={r.name} className="text-center flex-1">
                <div className="font-bold" style={{ color: C.ink2 }}>{r.formatted}</div>
                <div className="text-xs" style={{ color: C.mute }}>{r.name}</div>
              </div>
            ))}
          </div>
          <SaveResultButton
            resultType="pace"
            exerciseName={`${distance} ${unit}`}
            inputData={{ distance: Number(distance), time_minutes: Number(time), unit }}
            resultData={result as unknown as Record<string, unknown>}
          />
        </>
      )}
    </Card>
  );
}
