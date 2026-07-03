"use client";

// Muscle analytics: weekly volume per muscle from workout logs + Muscle
// Visualizer heatmap (volume mapped to a cold→hot color scale).

import { useEffect, useState } from "react";
import { Card, Chip, EmptyState, PageTitle, Bar, Spinner, SectionTitle, C } from "@/components/ui";
import { getProfile, getRecentActivity } from "@/lib/data";

const HEAT_COLORS = ["#f59e0b", "#f97316", "#ef4444"]; // low → high

export default function MusclesPage() {
  const [loading, setLoading] = useState(true);
  const [volumes, setVolumes] = useState<{ muscle: string; sessions: number }[]>([]);
  const [todayMuscles, setTodayMuscles] = useState<string[]>([]);
  const [gender, setGender] = useState("male");

  useEffect(() => {
    void (async () => {
      const [recent, profile] = await Promise.all([getRecentActivity(7), getProfile()]);
      if (profile?.muscle_model_gender) setGender(profile.muscle_model_gender);

      const counts = new Map<string, number>();
      const today = new Set<string>();
      const todayDate = new Date().toISOString().slice(0, 10);
      for (const w of recent.workouts) {
        if (w.status !== "completed") continue;
        const ex = w.exercises as { target_muscles?: string[] } | null;
        for (const m of (ex?.target_muscles ?? [])) {
          const key = m.toLowerCase();
          counts.set(key, (counts.get(key) ?? 0) + 1);
          if (w.date === todayDate) today.add(key);
        }
      }
      setVolumes([...counts.entries()].map(([muscle, sessions]) => ({ muscle, sessions }))
        .sort((a, b) => b.sessions - a.sessions));
      setTodayMuscles([...today]);
      setLoading(false);
    })();
  }, []);

  if (loading) return <Spinner label="Analyzing your week..." />;

  const max = Math.max(1, ...volumes.map((v) => v.sessions));
  const overtrained = volumes.filter((v) => v.sessions >= 5);
  const undertrained = volumes.filter((v) => v.sessions <= 1);

  const heatmapUrl = volumes.length > 0
    ? `/api/muscle-visualizer/heatmap?muscles=${encodeURIComponent(volumes.map((v) => v.muscle).join(","))}` +
      `&colors=${encodeURIComponent(volumes.map((v) => {
        const idx = Math.min(HEAT_COLORS.length - 1, Math.floor((v.sessions / max) * HEAT_COLORS.length));
        return HEAT_COLORS[idx];
      }).join(","))}` +
      `&gender=${gender}&size=large&format=png`
    : null;

  return (
    <div className="space-y-6">
      <PageTitle>Muscle Analytics</PageTitle>

      {volumes.length === 0 ? (
        <EmptyState title="No completed workouts this week"
          sub="Muscle analytics build up as you complete exercises with known target muscles (library exercises work best)." />
      ) : (
        <>
          <Card className="flex flex-col items-center py-6">
            <div className="text-xs uppercase tracking-widest mb-4" style={{ color: C.mute }}>
              Weekly Activation Heatmap
            </div>
            {heatmapUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={heatmapUrl} alt="Weekly muscle heatmap" className="max-h-96 rounded-lg"
                style={{ filter: "drop-shadow(0 2px 8px rgba(16,24,40,0.06))" }}
                onError={(e) => {
                  const img = e.target as HTMLImageElement;
                  img.replaceWith(Object.assign(document.createElement("div"), {
                    textContent: "Heatmap unavailable — add your RapidAPI key to enable muscle visuals.",
                    style: "color:#6b7280;font-size:12px;padding:24px;text-align:center",
                  }));
                }} />
            ) : null}
            <div className="flex gap-4 mt-4 text-xs">
              {[{ l: "Light", c: HEAT_COLORS[0] }, { l: "Moderate", c: HEAT_COLORS[1] }, { l: "Heavy", c: HEAT_COLORS[2] }].map((i) => (
                <div key={i.l} className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full" style={{ background: i.c }} />
                  <span style={{ color: C.mute }}>{i.l}</span>
                </div>
              ))}
            </div>
          </Card>

          {todayMuscles.length > 0 && (
            <Card>
              <SectionTitle>Trained today</SectionTitle>
              <div className="flex gap-1.5 flex-wrap">
                {todayMuscles.map((m) => <Chip key={m} label={m} color={C.blue} />)}
              </div>
            </Card>
          )}

          <Card className="space-y-3">
            <div className="font-bold mb-1" style={{ color: C.ink }}>Weekly Volume by Muscle</div>
            {volumes.map((v) => {
              const idx = Math.min(HEAT_COLORS.length - 1, Math.floor((v.sessions / max) * HEAT_COLORS.length));
              return (
                <div key={v.muscle} className="flex items-center gap-3">
                  <div className="w-28 text-xs text-right capitalize truncate" style={{ color: C.mute }}>{v.muscle}</div>
                  <div className="flex-1"><Bar pct={(v.sessions / max) * 100} color={HEAT_COLORS[idx]} /></div>
                  <div className="w-8 text-xs text-right font-mono" style={{ color: HEAT_COLORS[idx] }}>{v.sessions}</div>
                </div>
              );
            })}
          </Card>

          <div className="grid grid-cols-2 gap-4">
            <Card style={{ border: `1px solid ${C.red}25` }}>
              <div className="text-xs font-semibold mb-2" style={{ color: C.red }}>High volume (5+ sessions)</div>
              {overtrained.length === 0
                ? <div className="text-sm" style={{ color: C.mute }}>None — nice balance.</div>
                : overtrained.map((m) => <div key={m.muscle} className="text-sm capitalize" style={{ color: C.ink2 }}>{m.muscle}</div>)}
            </Card>
            <Card style={{ border: `1px solid ${C.amber}25` }}>
              <div className="text-xs font-semibold mb-2" style={{ color: C.amber }}>Low volume (≤1 session)</div>
              {undertrained.length === 0
                ? <div className="text-sm" style={{ color: C.mute }}>None this week.</div>
                : undertrained.map((m) => <div key={m.muscle} className="text-sm capitalize" style={{ color: C.ink2 }}>{m.muscle}</div>)}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
