"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Calculator, Ruler, Save, Trash2 } from "lucide-react";
import {
  Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import {
  bodyAdiposityIndex,
  navyBodyFat,
  waistToHeightRatio,
  waistToHipRatio,
  type BodyMetricGender,
} from "@/lib/body-metrics";
import { kgToLb, lbToKg } from "@/lib/calc";
import {
  deleteBodyMeasurement,
  getBodyFatResults,
  getBodyMeasurements,
  getProfile,
  saveBodyFatResult,
  saveBodyMeasurement,
  type BodyFatResultRow,
  type BodyMeasurementRow,
  type ProfileRow,
} from "@/lib/data";
import { shortDate, todayStr } from "@/lib/dates";
import { Btn, Card, Disclaimer, Input, MetricCard, Notice, PageTitle, PillGroup, Spinner, C } from "@/components/ui";

const BODY_FAT_DISCLAIMER =
  "Body fat estimates from tape measurements are approximate and are not medical advice. Measurement technique, hydration, posture, and formula choice can affect results.";

const MEASUREMENT_FIELDS = [
  { key: "height", label: "Height", kind: "length" },
  { key: "weight", label: "Weight", kind: "weight" },
  { key: "neck", label: "Neck", kind: "length" },
  { key: "waist", label: "Waist", kind: "length" },
  { key: "hips", label: "Hips", kind: "length" },
  { key: "chest", label: "Chest", kind: "length" },
  { key: "shoulders", label: "Shoulders", kind: "length" },
  { key: "leftBicep", label: "Left bicep", kind: "length" },
  { key: "rightBicep", label: "Right bicep", kind: "length" },
  { key: "leftForearm", label: "Left forearm", kind: "length" },
  { key: "rightForearm", label: "Right forearm", kind: "length" },
  { key: "abdomen", label: "Abdomen", kind: "length" },
  { key: "leftThigh", label: "Left thigh", kind: "length" },
  { key: "rightThigh", label: "Right thigh", kind: "length" },
  { key: "leftCalf", label: "Left calf", kind: "length" },
  { key: "rightCalf", label: "Right calf", kind: "length" },
  { key: "wrist", label: "Wrist", kind: "length" },
  { key: "ankle", label: "Ankle", kind: "length" },
] as const;

type FieldKey = (typeof MEASUREMENT_FIELDS)[number]["key"];
type FormState = Record<FieldKey, string>;

const emptyForm = MEASUREMENT_FIELDS.reduce((acc, field) => {
  acc[field.key] = "";
  return acc;
}, {} as FormState);

const round1 = (value: number) => Math.round(value * 10) / 10;
const round3 = (value: number) => Math.round(value * 1000) / 1000;

function toPositiveNumber(value: string) {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function displayLength(cm: number | null, units: "imperial" | "metric") {
  if (cm == null) return "";
  return units === "imperial" ? String(round1(cm / 2.54)) : String(round1(cm));
}

function displayWeight(kg: number | null, units: "imperial" | "metric") {
  if (kg == null) return "";
  return units === "imperial" ? String(round1(kgToLb(kg))) : String(round1(kg));
}

export default function BodyMeasurementsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [measurements, setMeasurements] = useState<BodyMeasurementRow[]>([]);
  const [results, setResults] = useState<BodyFatResultRow[]>([]);
  const [units, setUnits] = useState<"imperial" | "metric">("imperial");
  const [date, setDate] = useState(todayStr());
  const [form, setForm] = useState<FormState>(emptyForm);
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [p, bodyRows, fatRows] = await Promise.all([
      getProfile(),
      getBodyMeasurements(),
      getBodyFatResults(),
    ]);
    const preferredUnits = (p?.preferred_units ?? "imperial") === "metric" ? "metric" : "imperial";
    setProfile(p);
    setUnits(preferredUnits);
    setMeasurements(bodyRows);
    setResults(fatRows);
    setForm((current) => ({
      ...current,
      height: current.height || displayLength(p?.height_cm == null ? null : Number(p.height_cm), preferredUnits),
      weight: current.weight || displayWeight(p?.weight_kg == null ? null : Number(p.weight_kg), preferredUnits),
    }));
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const lengthToCm = (value: string) => {
    const n = toPositiveNumber(value);
    if (n == null) return null;
    return round1(units === "imperial" ? n * 2.54 : n);
  };

  const weightToKg = (value: string) => {
    const n = toPositiveNumber(value);
    if (n == null) return null;
    return round1(units === "imperial" ? lbToKg(n) : n);
  };

  const buildPayload = (): Partial<BodyMeasurementRow> => ({
    date,
    unit_system: units,
    height_cm: lengthToCm(form.height),
    weight_kg: weightToKg(form.weight),
    neck_cm: lengthToCm(form.neck),
    waist_cm: lengthToCm(form.waist),
    hips_cm: lengthToCm(form.hips),
    chest_cm: lengthToCm(form.chest),
    shoulders_cm: lengthToCm(form.shoulders),
    left_bicep_cm: lengthToCm(form.leftBicep),
    right_bicep_cm: lengthToCm(form.rightBicep),
    left_forearm_cm: lengthToCm(form.leftForearm),
    right_forearm_cm: lengthToCm(form.rightForearm),
    abdomen_cm: lengthToCm(form.abdomen),
    left_thigh_cm: lengthToCm(form.leftThigh),
    right_thigh_cm: lengthToCm(form.rightThigh),
    left_calf_cm: lengthToCm(form.leftCalf),
    right_calf_cm: lengthToCm(form.rightCalf),
    wrist_cm: lengthToCm(form.wrist),
    ankle_cm: lengthToCm(form.ankle),
    notes: notes.trim() || null,
  });

  const save = async (calculateBodyFat: boolean) => {
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const payload = buildPayload();
      const saved = await saveBodyMeasurement(payload);

      if (calculateBodyFat) {
        const gender: BodyMetricGender = profile?.gender === "female" ? "female" : "male";
        const result = navyBodyFat({
          gender,
          heightCm: payload.height_cm,
          neckCm: payload.neck_cm,
          waistCm: payload.waist_cm,
          hipsCm: payload.hips_cm,
        });
        if (!result.ok) {
          setMessage("Measurement saved.");
          setError(result.error);
          await load();
          return;
        }
        await saveBodyFatResult({
          body_measurement_id: saved.id,
          date,
          formula: "us_navy",
          body_fat_pct: result.bodyFatPct,
          input_data: {
            gender,
            height_cm: payload.height_cm,
            neck_cm: payload.neck_cm,
            waist_cm: payload.waist_cm,
            hips_cm: payload.hips_cm,
          },
          result_data: {
            requiredMeasurements: result.requiredMeasurements,
            waistToHeight: waistToHeightRatio(payload.waist_cm ?? 0, payload.height_cm ?? 0),
            waistToHip: waistToHipRatio(payload.waist_cm ?? 0, payload.hips_cm ?? 0),
            bai: bodyAdiposityIndex(payload.hips_cm ?? 0, payload.height_cm ?? 0),
          },
          is_public: false,
        });
      }

      setMessage(calculateBodyFat ? "Measurement and body fat estimate saved." : "Measurement saved.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save measurements.");
    } finally {
      setSaving(false);
    }
  };

  const deleteMeasurement = async (id: string) => {
    if (!confirm("Delete this body measurement? Linked body fat results will also be removed.")) return;
    await deleteBodyMeasurement(id);
    await load();
  };

  const latest = measurements[0] ?? null;
  const latestResult = results[0] ?? null;
  const lengthUnit = units === "imperial" ? "in" : "cm";
  const weightUnit = units === "imperial" ? "lbs" : "kg";
  const tooltipStyle = { background: C.card2, border: `1px solid ${C.border}`, borderRadius: 8, color: C.ink };

  const measurementChart = useMemo(() => measurements.slice().reverse().map((row) => ({
    day: shortDate(row.date),
    weight: row.weight_kg == null ? null : round1(units === "imperial" ? kgToLb(Number(row.weight_kg)) : Number(row.weight_kg)),
    waist: row.waist_cm == null ? null : round1(units === "imperial" ? Number(row.waist_cm) / 2.54 : Number(row.waist_cm)),
  })), [measurements, units]);

  const bodyFatChart = useMemo(() => results.slice().reverse().map((row) => ({
    day: shortDate(row.date),
    bodyFat: row.body_fat_pct == null ? null : round1(Number(row.body_fat_pct)),
  })), [results]);

  if (loading) return <Spinner label="Loading body measurements..." />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <PageTitle>Body Measurements</PageTitle>
        <PillGroup options={[{ label: "Imperial", value: "imperial" }, { label: "Metric", value: "metric" }]}
          value={units} onChange={setUnits} />
      </div>

      {message && <Notice>{message}</Notice>}
      {error && <Notice tone="warn">{error}</Notice>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard label="Latest weight" value={latest?.weight_kg == null ? "-" : round1(units === "imperial" ? kgToLb(Number(latest.weight_kg)) : Number(latest.weight_kg))} unit={latest?.weight_kg == null ? undefined : weightUnit} color={C.blue} />
        <MetricCard label="Latest waist" value={latest?.waist_cm == null ? "-" : round1(units === "imperial" ? Number(latest.waist_cm) / 2.54 : Number(latest.waist_cm))} unit={latest?.waist_cm == null ? undefined : lengthUnit} color={C.cyan} />
        <MetricCard label="Body fat estimate" value={latestResult?.body_fat_pct == null ? "-" : round1(Number(latestResult.body_fat_pct))} unit={latestResult?.body_fat_pct == null ? undefined : "%"} color={C.purple} />
      </div>

      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <Ruler size={16} style={{ color: C.cyan }} />
          <span className="font-bold" style={{ color: C.ink }}>Log measurements</span>
        </div>
        <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {MEASUREMENT_FIELDS.map((field) => (
            <Input key={field.key}
              label={`${field.label} (${field.kind === "weight" ? weightUnit : lengthUnit})`}
              type="number"
              inputMode="decimal"
              value={form[field.key]}
              onChange={(e) => setForm((current) => ({ ...current, [field.key]: e.target.value }))}
            />
          ))}
        </div>
        <div>
          <div className="text-xs uppercase tracking-widest mb-1" style={{ color: C.mute }}>Notes</div>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 rounded-lg text-sm outline-none resize-none"
            style={{ background: C.card2, border: `1px solid ${C.border}`, color: C.ink }}
            placeholder="Tape position, time of day, or anything that helps keep measurements consistent." />
        </div>
        <div className="flex gap-2 flex-wrap">
          <Btn onClick={() => save(false)} disabled={saving}><Save size={14} /> {saving ? "Saving..." : "Save measurements"}</Btn>
          <Btn variant="outline" onClick={() => save(true)} disabled={saving}><Calculator size={14} /> Save + estimate body fat</Btn>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <div className="font-bold mb-4" style={{ color: C.ink }}>Weight and waist trend</div>
          {measurementChart.length > 1 ? (
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={measurementChart}>
                <XAxis dataKey="day" tick={{ fill: C.mute, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: C.mute, fontSize: 11 }} axisLine={false} tickLine={false} width={36} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="weight" name={`Weight (${weightUnit})`} stroke={C.blue} strokeWidth={2} dot={{ r: 3 }} connectNulls />
                <Line type="monotone" dataKey="waist" name={`Waist (${lengthUnit})`} stroke={C.cyan} strokeWidth={2} dot={{ r: 3 }} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-sm" style={{ color: C.mute }}>Add two measurements to see a trend.</div>
          )}
        </Card>

        <Card>
          <div className="font-bold mb-4" style={{ color: C.ink }}>Body fat trend</div>
          {bodyFatChart.length > 1 ? (
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={bodyFatChart}>
                <XAxis dataKey="day" tick={{ fill: C.mute, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: C.mute, fontSize: 11 }} axisLine={false} tickLine={false} width={36} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="bodyFat" name="Body fat %" stroke={C.purple} strokeWidth={2} dot={{ r: 3 }} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-sm" style={{ color: C.mute }}>Save two estimates to see a trend.</div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <div className="font-bold mb-3" style={{ color: C.ink }}>Measurement guide</div>
          <ul className="text-sm space-y-2" style={{ color: C.ink2 }}>
            <li>Neck: around the neck below the larynx.</li>
            <li>Waist: around the narrowest point or around the navel, depending on formula.</li>
            <li>Hips: widest point around hips/glutes.</li>
            <li>Biceps/thigh/calf: measure the midpoint or widest point consistently.</li>
          </ul>
        </Card>

        <Card>
          <div className="font-bold mb-3" style={{ color: C.ink }}>Recent entries</div>
          {measurements.length === 0 ? (
            <div className="text-sm" style={{ color: C.mute }}>No measurements yet.</div>
          ) : (
            <div className="space-y-3">
              {measurements.slice(0, 8).map((row) => (
                <div key={row.id} className="flex items-center gap-3 border-b pb-3 last:border-0 last:pb-0" style={{ borderColor: C.border }}>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold" style={{ color: C.ink }}>{shortDate(row.date)}</div>
                    <div className="text-xs" style={{ color: C.mute }}>
                      {[
                        row.weight_kg == null ? null : `${round1(units === "imperial" ? kgToLb(Number(row.weight_kg)) : Number(row.weight_kg))} ${weightUnit}`,
                        row.waist_cm == null ? null : `waist ${round1(units === "imperial" ? Number(row.waist_cm) / 2.54 : Number(row.waist_cm))} ${lengthUnit}`,
                        row.neck_cm == null ? null : `neck ${round1(units === "imperial" ? Number(row.neck_cm) / 2.54 : Number(row.neck_cm))} ${lengthUnit}`,
                      ].filter(Boolean).join(" - ")}
                    </div>
                  </div>
                  <button type="button" onClick={() => deleteMeasurement(row.id)} aria-label="Delete measurement">
                    <Trash2 size={15} style={{ color: C.mute }} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Disclaimer>{BODY_FAT_DISCLAIMER}</Disclaimer>
      <Disclaimer>Measurements are private by default. Body fat estimates are only shared if you later make a result public from privacy controls.</Disclaimer>
    </div>
  );
}
