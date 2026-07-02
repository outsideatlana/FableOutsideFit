"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Shield, Trash2 } from "lucide-react";
import { Btn, Card, Input, Notice, PageTitle, Spinner, C } from "@/components/ui";
import {
  deleteOwnPublicProfile,
  getOwnPublicProfile,
  getProfile,
  upsertPublicProfile,
  type ProfileRow,
  type PublicProfileRow,
} from "@/lib/data";
import { sanitizeSlug, isValidPublicSlug } from "@/lib/public-profile";
import { supabaseBrowser } from "@/lib/supabase/client";

type PrivacyForm = Pick<PublicProfileRow,
  "slug" | "display_name" | "bio" | "is_public" | "show_goals" | "show_streak" |
  "show_total_workouts" | "show_total_reps" | "show_distance" | "show_strength_results" |
  "show_body_fat_result" | "show_achievements"
>;

function defaults(profile: ProfileRow | null): PrivacyForm {
  const displayName = profile?.display_name?.trim() || "Athlete";
  const slug = sanitizeSlug(displayName) || "athlete";
  return {
    slug,
    display_name: displayName,
    bio: "",
    is_public: false,
    show_goals: true,
    show_streak: true,
    show_total_workouts: true,
    show_total_reps: true,
    show_distance: true,
    show_strength_results: false,
    show_body_fat_result: false,
    show_achievements: true,
  };
}

const TOGGLES: { key: keyof PrivacyForm; label: string; sub: string; careful?: boolean }[] = [
  { key: "is_public", label: "Public profile", sub: "Make your /u page visible to anyone with the link." },
  { key: "show_goals", label: "Show goals", sub: "Display goal visibility on your public profile." },
  { key: "show_streak", label: "Show streak", sub: "Reserved for a future safe aggregate." },
  { key: "show_total_workouts", label: "Show total workouts", sub: "Reserved for a future safe aggregate." },
  { key: "show_total_reps", label: "Show total reps", sub: "Reserved for a future safe aggregate." },
  { key: "show_distance", label: "Show distance", sub: "Reserved for a future safe aggregate." },
  { key: "show_strength_results", label: "Show public strength results", sub: "Only results you save as public can appear.", careful: true },
  { key: "show_body_fat_result", label: "Show public body fat result", sub: "Only body fat results explicitly marked public can appear.", careful: true },
  { key: "show_achievements", label: "Show achievements", sub: "Reserved for public badges and milestones." },
];

export default function PrivacyPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [publicProfile, setPublicProfile] = useState<PublicProfileRow | null>(null);
  const [form, setForm] = useState<PrivacyForm | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [p, pp] = await Promise.all([getProfile(), getOwnPublicProfile()]);
    setProfile(p);
    setPublicProfile(pp);
    setForm(pp ? {
      slug: pp.slug,
      display_name: pp.display_name,
      bio: pp.bio ?? "",
      is_public: pp.is_public,
      show_goals: pp.show_goals,
      show_streak: pp.show_streak,
      show_total_workouts: pp.show_total_workouts,
      show_total_reps: pp.show_total_reps,
      show_distance: pp.show_distance,
      show_strength_results: pp.show_strength_results,
      show_body_fat_result: pp.show_body_fat_result,
      show_achievements: pp.show_achievements,
    } : defaults(p));
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const say = (message: string) => {
    setFlash(message);
    setTimeout(() => setFlash(null), 2500);
  };

  const save = async () => {
    if (!form) return;
    setSaving(true);
    setError(null);
    try {
      const slug = sanitizeSlug(form.slug);
      if (!isValidPublicSlug(slug)) {
        setError("Slug must be 3-30 lowercase letters, numbers, or hyphens.");
        return;
      }
      if (!form.display_name.trim()) {
        setError("Display name is required.");
        return;
      }
      const saved = await upsertPublicProfile({
        ...form,
        slug,
        display_name: form.display_name.trim(),
        bio: form.bio?.trim() || null,
        is_public: form.is_public ?? false,
        show_strength_results: form.show_strength_results ?? false,
        show_body_fat_result: form.show_body_fat_result ?? false,
      });
      setPublicProfile(saved);
      setForm({
        slug: saved.slug,
        display_name: saved.display_name,
        bio: saved.bio ?? "",
        is_public: saved.is_public,
        show_goals: saved.show_goals,
        show_streak: saved.show_streak,
        show_total_workouts: saved.show_total_workouts,
        show_total_reps: saved.show_total_reps,
        show_distance: saved.show_distance,
        show_strength_results: saved.show_strength_results,
        show_body_fat_result: saved.show_body_fat_result,
        show_achievements: saved.show_achievements,
      });
      say("Privacy settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save privacy settings.");
    } finally {
      setSaving(false);
    }
  };

  const deletePublicProfile = async () => {
    if (!confirm("Delete your public profile? This removes the shared page but keeps private fitness data.")) return;
    await deleteOwnPublicProfile();
    setPublicProfile(null);
    setForm(defaults(profile));
    say("Public profile deleted.");
  };

  const deletePrivateBodyData = async () => {
    if (!confirm("Delete all private body measurements and body fat results? This cannot be undone.")) return;
    const supa = supabaseBrowser();
    await supa.from("body_fat_results").delete().gte("created_at", "1970-01-01");
    await supa.from("body_measurements").delete().gte("created_at", "1970-01-01");
    say("Body measurement data deleted.");
  };

  if (loading || !form) return <Spinner label="Loading privacy controls..." />;

  const publicUrl = publicProfile?.is_public ? `/u/${publicProfile.slug}` : null;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageTitle>Privacy</PageTitle>
      {flash && <Notice>{flash}</Notice>}
      {error && <Notice tone="error">{error}</Notice>}

      <Card className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: C.green + "18" }}>
            <Shield size={18} style={{ color: C.green }} />
          </div>
          <div>
            <div className="font-bold" style={{ color: C.ink }}>Public profile controls</div>
            <div className="text-xs" style={{ color: C.mute }}>Everything starts private. You choose what can appear publicly.</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input label="Display name" value={form.display_name}
            onChange={(e) => setForm((current) => current && { ...current, display_name: e.target.value })} />
          <Input label="Public slug" value={form.slug}
            onChange={(e) => setForm((current) => current && { ...current, slug: sanitizeSlug(e.target.value) })}
            placeholder="alex-fitness" />
        </div>
        <div>
          <div className="text-xs uppercase tracking-widest mb-1" style={{ color: C.mute }}>Bio</div>
          <textarea value={form.bio ?? ""} onChange={(e) => setForm((current) => current && { ...current, bio: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 rounded-lg text-sm outline-none resize-none"
            style={{ background: C.card2, border: `1px solid ${C.border}`, color: C.ink }}
            placeholder="Training focus, favorite lifts, or a short intro." />
        </div>

        <div className="space-y-3">
          {TOGGLES.map((item) => {
            const checked = Boolean(form[item.key]);
            return (
              <button key={item.key} type="button"
                onClick={() => setForm((current) => current && { ...current, [item.key]: !checked })}
                className="w-full flex items-center gap-3 text-left rounded-lg p-3"
                style={{ background: C.card2, border: `1px solid ${item.careful && checked ? C.amber + "55" : C.border}` }}>
                {checked ? <Eye size={16} style={{ color: item.careful ? C.amber : C.green }} /> : <EyeOff size={16} style={{ color: C.mute }} />}
                <div className="flex-1">
                  <div className="text-sm font-semibold" style={{ color: C.ink }}>{item.label}</div>
                  <div className="text-xs" style={{ color: C.mute }}>{item.sub}</div>
                </div>
                <span className="text-xs font-semibold" style={{ color: checked ? C.green : C.mute }}>{checked ? "On" : "Off"}</span>
              </button>
            );
          })}
        </div>

        <div className="flex gap-2 flex-wrap">
          <Btn onClick={save} disabled={saving}>{saving ? "Saving..." : "Save privacy settings"}</Btn>
          {publicUrl && <Link href={publicUrl}><Btn variant="outline">View public page</Btn></Link>}
        </div>
      </Card>

      <Card style={{ borderColor: C.red + "30" }} className="space-y-3">
        <div className="font-bold" style={{ color: C.red }}>Delete controls</div>
        <button type="button" onClick={deletePublicProfile} className="flex items-center gap-3 w-full text-left cursor-pointer">
          <Trash2 size={15} style={{ color: C.red }} />
          <div>
            <div className="text-sm font-semibold" style={{ color: C.ink }}>Delete public profile</div>
            <div className="text-xs" style={{ color: C.mute }}>Keeps workouts, health logs, measurements, and saved results private.</div>
          </div>
        </button>
        <button type="button" onClick={deletePrivateBodyData} className="flex items-center gap-3 w-full text-left cursor-pointer border-t pt-3"
          style={{ borderColor: C.red + "30" }}>
          <Trash2 size={15} style={{ color: C.red }} />
          <div>
            <div className="text-sm font-semibold" style={{ color: C.ink }}>Delete body measurement data</div>
            <div className="text-xs" style={{ color: C.mute }}>Deletes private body measurements and body fat results only.</div>
          </div>
        </button>
      </Card>
    </div>
  );
}
