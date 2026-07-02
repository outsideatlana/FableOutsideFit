"use client";

// Settings: profile/goals, units, muscle model, reminders (browser
// notifications), data export, API status, and account actions.

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Download, LogOut, Plus, Target, Trash2, User, Gauge, RefreshCw, Ruler, Shield } from "lucide-react";
import { Btn, Card, Notice, PageTitle, PillGroup, Select, Spinner, C } from "@/components/ui";
import { getProfile, updateProfile, signOut, getUser, type ProfileRow } from "@/lib/data";
import { supabaseBrowser } from "@/lib/supabase/client";
import { requestNotificationPermission } from "@/lib/notifications";

interface ReminderRow {
  id: string;
  reminder_type: string;
  time: string;
  enabled: boolean;
  days_of_week: number[];
  message: string | null;
}

const REMINDER_TYPES = [
  { label: "Workout", value: "workout" },
  { label: "Meal", value: "meal" },
  { label: "Hydration", value: "hydration" },
  { label: "Health log", value: "health_log" },
];

export default function SettingsPage() {
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [reminders, setReminders] = useState<ReminderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState<string | null>(null);
  const [apiStatus, setApiStatus] = useState<string | null>(null);

  // new reminder form
  const [newType, setNewType] = useState("workout");
  const [newTime, setNewTime] = useState("07:00");

  const load = useCallback(async () => {
    const [p, r] = await Promise.all([
      getProfile(),
      supabaseBrowser().from("reminders").select("*").order("time"),
    ]);
    setProfile(p);
    setReminders((r.data ?? []) as ReminderRow[]);
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const say = (msg: string) => {
    setFlash(msg);
    setTimeout(() => setFlash(null), 2500);
  };

  const setUnits = async (units: string) => {
    await updateProfile({ preferred_units: units });
    say("Units updated.");
    void load();
  };

  const setMuscleModel = async (gender: string) => {
    await updateProfile({ muscle_model_gender: gender });
    say("Muscle model updated.");
    void load();
  };

  const addReminder = async () => {
    const user = await getUser();
    if (!user) return;
    const granted = await requestNotificationPermission();
    await supabaseBrowser().from("reminders").insert({
      user_id: user.id,
      reminder_type: newType,
      time: newTime,
      enabled: true,
      days_of_week: [0, 1, 2, 3, 4, 5, 6],
    });
    say(granted
      ? "Reminder added — browser notifications enabled."
      : "Reminder added — it will show in-app while FitCommand is open (browser notifications blocked).");
    void load();
  };

  const toggleReminder = async (r: ReminderRow) => {
    await supabaseBrowser().from("reminders").update({ enabled: !r.enabled }).eq("id", r.id);
    void load();
  };

  const deleteReminder = async (id: string) => {
    await supabaseBrowser().from("reminders").delete().eq("id", id);
    void load();
  };

  const exportData = async () => {
    const supa = supabaseBrowser();
    const tables = ["profiles", "exercises", "routines", "routine_exercises", "daily_goals",
      "workout_logs", "set_logs", "food_items", "meal_logs", "recipes", "health_logs",
      "body_measurements", "body_fat_results", "fitness_profile_results", "ai_workout_plans", "reminders"];
    const dump: Record<string, unknown> = { exportedAt: new Date().toISOString() };
    for (const t of tables) {
      const { data } = await supa.from(t).select("*");
      dump[t] = data ?? [];
    }
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `fitcommand-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    say("Export downloaded.");
  };

  const resetToday = async () => {
    if (!confirm("Reset today's workout progress? Your plan stays, completed counts are cleared.")) return;
    const today = new Date().toISOString().slice(0, 10);
    await supabaseBrowser().from("workout_logs")
      .update({ completed_reps: 0, completed_sets: 0, completed_distance: null, status: "incomplete" })
      .eq("date", today);
    say("Today's progress reset.");
  };

  const clearAllData = async () => {
    if (!confirm("Delete ALL your FitCommand data (workouts, meals, health logs, routines)? This cannot be undone.")) return;
    if (!confirm("Are you absolutely sure? This permanently deletes your logs.")) return;
    const supa = supabaseBrowser();
    // dependency order: children before parents
    for (const t of ["set_logs", "workout_logs", "routine_exercises", "daily_goals", "meal_logs",
      "recipes", "food_items", "health_logs", "body_fat_results", "body_measurements",
      "fitness_profile_results", "ai_workout_plans",
      "reminders", "routines", "exercises"]) {
      await supa.from(t).delete().gte("created_at", "1970-01-01");
    }
    say("All data cleared.");
  };

  const checkApi = async () => {
    setApiStatus("Checking...");
    try {
      const res = await fetch("/api/status/exercisedb");
      const json = await res.json();
      if (!json.configured) setApiStatus("RapidAPI key not configured — external data disabled, local features work.");
      else if (json.v2 && !json.v2.error) setApiStatus("ExerciseDB V2: online ✓");
      else setApiStatus("ExerciseDB V2: unreachable — check your RapidAPI subscription.");
    } catch {
      setApiStatus("Status check failed.");
    }
  };

  if (loading) return <Spinner label="Loading settings..." />;
  const goalCount = (profile?.fitness_goals?.length ?? 0) || (profile?.fitness_goal ? 1 : 0);

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <PageTitle>Settings</PageTitle>
      {flash && <Notice>{flash}</Notice>}

      {/* Account */}
      <div>
        <div className="text-xs uppercase tracking-widest mb-2 px-1" style={{ color: C.mute }}>Account</div>
        <Card className="space-y-4">
          <Link href="/setup" className="flex items-center gap-3">
            <User size={16} style={{ color: C.mute }} />
            <div className="flex-1">
              <div className="text-sm font-semibold" style={{ color: C.ink }}>Profile &amp; goals</div>
              <div className="text-xs" style={{ color: C.mute }}>
                {profile?.display_name ?? "Athlete"} · {goalCount} {goalCount === 1 ? "goal" : "goals"}
              </div>
            </div>
            <Target size={14} style={{ color: C.mute }} />
          </Link>
          <Link href="/body-measurements" className="flex items-center gap-3 border-t pt-3" style={{ borderColor: C.border }}>
            <Ruler size={16} style={{ color: C.mute }} />
            <div className="flex-1">
              <div className="text-sm font-semibold" style={{ color: C.ink }}>Body measurements</div>
              <div className="text-xs" style={{ color: C.mute }}>Tape measurements, body fat estimates, and trends</div>
            </div>
            <Target size={14} style={{ color: C.mute }} />
          </Link>
          <Link href="/privacy" className="flex items-center gap-3 border-t pt-3" style={{ borderColor: C.border }}>
            <Shield size={16} style={{ color: C.mute }} />
            <div className="flex-1">
              <div className="text-sm font-semibold" style={{ color: C.ink }}>Privacy &amp; public profile</div>
              <div className="text-xs" style={{ color: C.mute }}>Shared page, visibility toggles, and delete controls</div>
            </div>
            <Target size={14} style={{ color: C.mute }} />
          </Link>
          <div className="border-t pt-3 space-y-3" style={{ borderColor: C.border }}>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-sm" style={{ color: C.ink2 }}><Gauge size={13} className="inline mr-1" /> Units</span>
              <PillGroup options={[{ label: "Imperial", value: "imperial" }, { label: "Metric", value: "metric" }]}
                value={profile?.preferred_units ?? "imperial"} onChange={setUnits} />
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-sm" style={{ color: C.ink2 }}>Muscle diagram model</span>
              <PillGroup color={C.purple} options={[{ label: "Male", value: "male" }, { label: "Female", value: "female" }]}
                value={profile?.muscle_model_gender ?? "male"} onChange={setMuscleModel} />
            </div>
          </div>
        </Card>
      </div>

      {/* Reminders */}
      <div>
        <div className="text-xs uppercase tracking-widest mb-2 px-1" style={{ color: C.mute }}>Reminders</div>
        <Card className="space-y-3">
          {reminders.length === 0 && (
            <p className="text-sm" style={{ color: C.mute }}>
              No reminders yet. They fire as browser notifications (or in-app banners) while FitCommand is open.
            </p>
          )}
          {reminders.map((r) => (
            <div key={r.id} className="flex items-center gap-3">
              <Bell size={14} style={{ color: r.enabled ? C.cyan : C.mute }} />
              <div className="flex-1">
                <div className="text-sm font-medium capitalize" style={{ color: r.enabled ? C.ink : C.mute }}>
                  {r.reminder_type.replace("_", " ")} · {r.time.slice(0, 5)}
                </div>
              </div>
              <button onClick={() => toggleReminder(r)}
                className="px-2 py-0.5 rounded-full text-xs font-semibold cursor-pointer"
                style={{ background: r.enabled ? C.green + "20" : "rgba(255,255,255,0.06)", color: r.enabled ? C.green : C.mute }}>
                {r.enabled ? "On" : "Off"}
              </button>
              <button onClick={() => deleteReminder(r.id)} className="cursor-pointer">
                <Trash2 size={13} style={{ color: C.mute }} />
              </button>
            </div>
          ))}
          <div className="flex gap-2 items-end pt-2 border-t flex-wrap" style={{ borderColor: C.border }}>
            <div className="flex-1 min-w-32">
              <Select label="Type" value={newType} onChange={(e) => setNewType(e.target.value)}>
                {REMINDER_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </Select>
            </div>
            <div className="w-32">
              <label className="text-xs uppercase tracking-widest block mb-1" style={{ color: C.mute }}>Time</label>
              <input type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm outline-none"
                style={{ background: C.card2, border: `1px solid ${C.border}`, color: C.ink }} />
            </div>
            <Btn small onClick={addReminder}><Plus size={11} /> Add</Btn>
          </div>
        </Card>
      </div>

      {/* Data */}
      <div>
        <div className="text-xs uppercase tracking-widest mb-2 px-1" style={{ color: C.mute }}>Data</div>
        <Card className="space-y-3">
          <button onClick={exportData} className="flex items-center gap-3 w-full text-left cursor-pointer">
            <Download size={15} style={{ color: C.mute }} />
            <div>
              <div className="text-sm font-semibold" style={{ color: C.ink }}>Export all data (JSON)</div>
              <div className="text-xs" style={{ color: C.mute }}>Workouts, meals, health logs, routines, plans</div>
            </div>
          </button>
          <button onClick={resetToday} className="flex items-center gap-3 w-full text-left cursor-pointer border-t pt-3"
            style={{ borderColor: C.border }}>
            <RefreshCw size={15} style={{ color: C.mute }} />
            <div>
              <div className="text-sm font-semibold" style={{ color: C.ink }}>Reset today&apos;s progress</div>
              <div className="text-xs" style={{ color: C.mute }}>Clears completed counts, keeps the plan</div>
            </div>
          </button>
          <button onClick={checkApi} className="flex items-center gap-3 w-full text-left cursor-pointer border-t pt-3"
            style={{ borderColor: C.border }}>
            <RefreshCw size={15} style={{ color: C.mute }} />
            <div>
              <div className="text-sm font-semibold" style={{ color: C.ink }}>Check API status</div>
              <div className="text-xs" style={{ color: apiStatus ? C.cyan : C.mute }}>
                {apiStatus ?? "ExerciseDB V2 + legacy health check"}
              </div>
            </div>
          </button>
        </Card>
      </div>

      {/* Danger zone */}
      <div>
        <div className="text-xs uppercase tracking-widest mb-2 px-1" style={{ color: C.red }}>Danger Zone</div>
        <Card style={{ borderColor: C.red + "30" }} className="space-y-3">
          <button onClick={clearAllData} className="flex items-center gap-3 w-full text-left cursor-pointer">
            <Trash2 size={15} style={{ color: C.red }} />
            <span className="text-sm font-semibold" style={{ color: C.red }}>Clear all data</span>
          </button>
          <button onClick={signOut} className="flex items-center gap-3 w-full text-left cursor-pointer border-t pt-3"
            style={{ borderColor: C.red + "30" }}>
            <LogOut size={15} style={{ color: C.red }} />
            <span className="text-sm font-semibold" style={{ color: C.red }}>Log out</span>
          </button>
        </Card>
      </div>

      {/* Planned features — honest labels, not fakes */}
      <Card>
        <div className="text-xs uppercase tracking-widest mb-2" style={{ color: C.mute }}>Planned features</div>
        <ul className="text-xs space-y-1" style={{ color: C.mute }}>
          <li>• Camera / motion-based rep counting (computer vision or wearables). Current version uses manual counting for accuracy.</li>
          <li>• GPS walk tracking — distance is currently manual entry.</li>
          <li>• Push notifications when the app is closed (needs a push service; reminders currently fire while the app is open).</li>
          <li>• Data import from FitBit / Apple Health.</li>
        </ul>
      </Card>
    </div>
  );
}
