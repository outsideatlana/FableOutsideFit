"use client";

// Browser reminders: uses the Notification API when granted, with an in-app
// alert fallback. Checks saved reminders once a minute while the app is open.
// (True push notifications require a push service — labeled as planned.)

import { supabaseBrowser } from "@/lib/supabase/client";

interface ReminderRow {
  id: string;
  reminder_type: string;
  time: string; // "HH:MM:SS"
  enabled: boolean;
  days_of_week: number[];
  message: string | null;
}

const fired = new Set<string>();

export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  return (await Notification.requestPermission()) === "granted";
}

function defaultMessage(type: string) {
  switch (type) {
    case "workout": return "Time to train — your workout is waiting.";
    case "meal": return "Don't forget to log your meal.";
    case "hydration": return "Hydration check — drink some water.";
    case "health_log": return "Quick health check-in: weight, sleep, mood.";
    default: return "FitCommand reminder";
  }
}

async function checkReminders() {
  try {
    const { data } = await supabaseBrowser()
      .from("reminders")
      .select("id, reminder_type, time, enabled, days_of_week, message")
      .eq("enabled", true);
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const day = now.getDay();
    const todayKey = now.toDateString();

    for (const r of (data ?? []) as ReminderRow[]) {
      const rTime = r.time.slice(0, 5);
      const days = Array.isArray(r.days_of_week) ? r.days_of_week : [0, 1, 2, 3, 4, 5, 6];
      const key = `${r.id}:${todayKey}`;
      if (rTime === hhmm && days.includes(day) && !fired.has(key)) {
        fired.add(key);
        const body = r.message || defaultMessage(r.reminder_type);
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("FitCommand", { body, icon: "/icon-192.png" });
        } else {
          // in-app fallback
          window.dispatchEvent(new CustomEvent("fitcommand:reminder", { detail: body }));
        }
      }
    }
  } catch {
    // reminders are best-effort
  }
}

/** Start the in-app reminder loop; returns a cleanup function. */
export function scheduleInAppReminders(): () => void {
  if (typeof window === "undefined") return () => {};
  const interval = window.setInterval(checkReminders, 60_000);
  void checkReminders();
  return () => window.clearInterval(interval);
}
