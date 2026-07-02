"use client";

// Progress: streaks + charts (weight, reps, calories eat vs burn, protein,
// walking distance, consistency) from the last 30 days, plus smart coaching.

import { useEffect, useState } from "react";
import { Check, Flame, Star } from "lucide-react";
import {
  Area, AreaChart, Bar as RBar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Card, MetricCard, PageTitle, Spinner, Notice, C } from "@/components/ui";
import { computeStreak, getRecentActivity } from "@/lib/data";
import { shortDate } from "@/lib/dates";
import { kgToLb } from "@/lib/calc";

interface DayAgg {
  day: string;
  reps: number;
  eat: number;
  burn: number;
  protein: number;
  distance: number;
  completed: number;
}

export default function ProgressPage() {
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState<DayAgg[]>([]);
  const [weights, setWeights] = useState<{ day: string; lbs: number }[]>([]);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [sessions, setSessions] = useState(0);
  const [coaching, setCoaching] = useState<string[]>([]);

  useEffect(() => {
    void (async () => {
      const recent = await getRecentActivity(30);
      const agg = new Map<string, DayAgg>();
      for (const d of recent.days) {
        agg.set(d, { day: shortDate(d), reps: 0, eat: 0, burn: 0, protein: 0, distance: 0, completed: 0 });
      }
      for (const w of recent.workouts) {
        const a = agg.get(w.date);
        if (!a) continue;
        a.reps += Number(w.completed_reps) || 0;
        a.burn += Number(w.calories_burned_estimate) || 0;
        a.distance += Number(w.completed_distance) || 0;
        if (w.status === "completed") a.completed++;
      }
      for (const m of recent.meals) {
        const a = agg.get(m.date);
        if (!a) continue;
        a.eat += Number(m.calories) || 0;
        a.protein += Number(m.protein_g) || 0;
      }
      const list = recent.days.map((d) => agg.get(d)!).map((a) => ({
        ...a,
        reps: Math.round(a.reps), eat: Math.round(a.eat), burn: Math.round(a.burn),
        protein: Math.round(a.protein), distance: Math.round(a.distance * 100) / 100,
      }));
      setDays(list);

      setWeights(recent.health
        .filter((h) => h.weight_kg != null)
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((h) => ({ day: shortDate(h.date), lbs: Math.round(kgToLb(Number(h.weight_kg)) * 10) / 10 })));

      const s = computeStreak(recent.workouts as { date: string; status: string }[]);
      setStreak(s);

      // best streak within window
      const done = new Set(recent.workouts.filter((w) => w.status === "completed").map((w) => w.date));
      let best = 0, cur = 0;
      for (const d of recent.days) {
        cur = done.has(d) ? cur + 1 : 0;
        best = Math.max(best, cur);
      }
      setBestStreak(best);
      setSessions(done.size);

      // Smart coaching — trend-based, encouraging, never medical.
      const tips: string[] = [];
      const last7 = list.slice(-7);
      const trained7 = last7.filter((d) => d.completed > 0).length;
      const avgProtein = last7.reduce((x, d) => x + d.protein, 0) / 7;
      const sleepVals = recent.health.map((h) => Number(h.sleep_hours)).filter((v) => v > 0);
      if (s >= 7) tips.push(`🔥 ${s} days straight — that consistency is what actually builds results.`);
      else if (s === 0 && trained7 > 0) tips.push("Missed a day? No problem — one day off doesn't undo your progress. Pick it back up today.");
      if (trained7 >= 6) tips.push("You've trained almost every day this week. Consider one full rest day for recovery.");
      if (trained7 <= 2 && sessions > 0) tips.push("Light week so far. If your targets feel heavy, shrink them a little — small consistent wins beat big sporadic ones.");
      if (avgProtein > 0 && avgProtein < 80) tips.push("Protein has been on the low side. Eggs, Greek yogurt, chicken, or a shake can close the gap.");
      if (sleepVals.length >= 3 && sleepVals.reduce((a, b) => a + b, 0) / sleepVals.length < 6.5) {
        tips.push("Sleep has been short lately — consider keeping today's session lighter.");
      }
      if (tips.length === 0 && sessions === 0) tips.push("Log your first workout and the coaching insights will start here.");
      setCoaching(tips);

      setLoading(false);
    })();
  }, []);

  if (loading) return <Spinner label="Crunching your numbers..." />;

  const tooltipStyle = { background: C.card2, border: `1px solid ${C.border}`, borderRadius: 8, color: C.ink };

  return (
    <div className="space-y-6">
      <PageTitle>Progress</PageTitle>

      <div className="grid grid-cols-3 gap-4">
        <MetricCard label="Current Streak" value={streak} unit="days" color={C.amber} icon={Flame} />
        <MetricCard label="Best (30d)" value={bestStreak} unit="days" color={C.blue} icon={Star} />
        <MetricCard label="Active Days" value={sessions} unit="/ 30" color={C.green} icon={Check} />
      </div>

      {coaching.length > 0 && (
        <div className="space-y-2">
          {coaching.map((tip, i) => <Notice key={i}>{tip}</Notice>)}
        </div>
      )}

      {weights.length > 1 && (
        <Card>
          <div className="font-bold mb-4" style={{ color: C.ink }}>Body Weight</div>
          <ResponsiveContainer width="100%" height={150}>
            <AreaChart data={weights}>
              <defs>
                <linearGradient id="wGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={C.blue} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={C.blue} stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" tick={{ fill: C.mute, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={["auto", "auto"]} tick={{ fill: C.mute, fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
              <Tooltip contentStyle={tooltipStyle} />
              <Area type="monotone" dataKey="lbs" stroke={C.blue} fill="url(#wGrad)" strokeWidth={2} dot={{ fill: C.blue, r: 3 }} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
      )}

      <Card>
        <div className="font-bold mb-4" style={{ color: C.ink }}>Daily Reps (30 days)</div>
        <ResponsiveContainer width="100%" height={120}>
          <BarChart data={days} barSize={8}>
            <XAxis dataKey="day" tick={{ fill: C.mute, fontSize: 10 }} axisLine={false} tickLine={false} interval={4} />
            <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
            <RBar dataKey="reps" fill={C.purple} radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card>
        <div className="font-bold mb-4" style={{ color: C.ink }}>Calories — Eaten vs Burned</div>
        <ResponsiveContainer width="100%" height={150}>
          <BarChart data={days} barSize={6} barGap={1}>
            <XAxis dataKey="day" tick={{ fill: C.mute, fontSize: 10 }} axisLine={false} tickLine={false} interval={4} />
            <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
            <RBar dataKey="eat" name="Eaten" fill={C.orange} radius={[3, 3, 0, 0]} />
            <RBar dataKey="burn" name="Burned" fill={C.green} radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <div className="font-bold mb-4" style={{ color: C.ink }}>Protein (g/day)</div>
          <ResponsiveContainer width="100%" height={110}>
            <BarChart data={days} barSize={8}>
              <XAxis dataKey="day" tick={{ fill: C.mute, fontSize: 10 }} axisLine={false} tickLine={false} interval={6} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
              <RBar dataKey="protein" fill={C.blue} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card>
          <div className="font-bold mb-4" style={{ color: C.ink }}>Walking Distance (mi/day)</div>
          <ResponsiveContainer width="100%" height={110}>
            <BarChart data={days} barSize={8}>
              <XAxis dataKey="day" tick={{ fill: C.mute, fontSize: 10 }} axisLine={false} tickLine={false} interval={6} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
              <RBar dataKey="distance" fill={C.cyan} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card>
        <div className="font-bold mb-3" style={{ color: C.ink }}>Consistency (exercises completed/day)</div>
        <div className="flex gap-1 flex-wrap">
          {days.map((d, i) => (
            <div key={i} title={`${d.day}: ${d.completed} completed`}
              className="w-5 h-5 rounded"
              style={{
                background: d.completed === 0 ? "rgba(255,255,255,0.06)"
                  : d.completed === 1 ? C.green + "40"
                  : d.completed === 2 ? C.green + "80" : C.green,
              }} />
          ))}
        </div>
      </Card>
    </div>
  );
}
