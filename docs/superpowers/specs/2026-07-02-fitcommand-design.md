# FitCommand — Design & Architecture Decisions

Date: 2026-07-02
Status: Approved-by-spec (user provided exhaustive requirements + Figma Make design export; this doc records the architecture decisions made to implement them)

## What we're building

A fitness/workout/nutrition/health tracking platform ("FitCommand", name taken from the provided design):

1. Responsive Next.js web app (PWA-installable), dark-mode-first, matching the provided Figma Make design (`Fitness Tracking App Design.zip`).
2. Native iOS app in Swift/SwiftUI.
3. Shared Supabase backend (project `uhzqlxkkegokklpapvmf`, https://uhzqlxkkegokklpapvmf.supabase.co): Auth, Postgres with RLS, same accounts/data for both clients.
4. Secure server-side RapidAPI wrapper layer — keys never reach any client.

The full functional requirements live in the user's build spec (workout goals, guided workout with manual rep counting, exercise library from ExerciseDB V2, muscle visualization, FitEngine AI plans, nutrition via MyFitnessPal2/API Ninjas/FatSecret4, fitness calculators, progress/health tracking, reminders). This doc records *how*, not *what*.

## Key decisions

### D1. Monorepo layout

```
/apps/web        Next.js 15 (App Router, TypeScript, Tailwind v4)
/apps/ios        SwiftUI app (FitnessApp) + XcodeGen project.yml
/supabase        SQL migrations (mirrors of what was applied via MCP)
/docs            This spec + notes
```

### D2. RapidAPI wrapper = Next.js API routes (not Edge Functions)

The spec allows either. Next.js API routes win because: one deployment, one env-var store (`RAPIDAPI_KEY` etc. server-side only), TypeScript shared with the web frontend, and the iOS app can call the same `https://<web-host>/api/...` routes. Supabase Edge Functions would add a second deploy target with no benefit here.

- Web frontend calls internal `/api/*` routes only.
- iOS calls the same routes, authenticated with the user's Supabase access token (`Authorization: Bearer <jwt>`), verified server-side via `supabase.auth.getUser(jwt)`.
- All external API responses are cached in the `api_cache` table with per-service TTLs.
- If `RAPIDAPI_KEY` is unset or an upstream call fails, routes return a structured `{ error, friendly: true }` payload; UI shows a friendly notice and keeps working from Supabase + cache.

### D3. AscendAPI contracts (fetched 2026-07-02 from docs.ascendapi.com/llms.txt per spec rule)

ExerciseDB V2 (`edb-with-videos-and-images-by-ascendapi.p.rapidapi.com`):
- `GET /api/v1/exercises` — filters: name, keywords, targetMuscles, secondaryMuscles, exerciseType, bodyParts, equipments; cursor pagination (`limit` 1–25, `after`, `before`); returns `exerciseId, name, equipments, bodyParts, exerciseType, targetMuscles, secondaryMuscles, keywords, imageUrl`.
- `GET /api/v1/exercises/search?search=` — fuzzy; returns `exerciseId, name, imageUrl`.
- `GET /api/v1/exercises/{exerciseId}` — adds `overview, instructions[], exerciseTips[], variations[], relatedExerciseIds[], videoUrl?, imageUrls{360p,480p,720p,1080p}`.
- `GET /api/v1/bodyparts | /equipments | /exercisetypes | /muscles`, `GET /api/v1/liveness`.

Muscle Visualizer (`muscle-visualizer-api.p.rapidapi.com`) — all return binary images:
- `GET /api/v1/visualize` (muscles, color, gender, background, size small|medium|large|xlarge, format jpeg|png|webp)
- `GET /api/v1/visualize/workout` (targetMuscles, targetMusclesColor, secondaryMuscles, secondaryMusclesColor, …)
- `GET /api/v1/visualize/heatmap` (muscles, colors — one per muscle, …)
- `GET /api/v1/muscles`, `GET /api/v1/liveness`.

Our `/api/muscle-visualizer/*` routes proxy the image bytes (so the key stays server-side) and cache by parameter hash.

Coming-soon fields (maleMuscleActivationUrl, difficultyLevel, caloriesBurned, movementType) are NOT used; fallbacks per spec (calculator API + local formulas for calories, manual/local difficulty, Muscle Visualizer for visuals).

### D4. Database schema

The 15 tables exactly as specced, plus:
- `handle_new_user()` trigger on `auth.users` → auto-creates `profiles` row.
- `set_updated_at()` trigger on all tables with `updated_at`.
- RLS enabled on every table; four policies per user-owned table (`auth.uid() = user_id`); `profiles` uses `auth.uid() = id`. `api_cache` is service-role only (no client policies) since only server routes touch it.
- Useful indexes: `(user_id, date)` on log tables, unique `cache_key` on api_cache, uniques to prevent duplicate day-rows where sensible.

Applied via Supabase MCP as named migrations; SQL also committed under `/supabase/migrations` for reproducibility.

### D5. Auth

Supabase email/password. Web: `@supabase/ssr` with cookie sessions, middleware-protected `(app)` route group, redirect to `/login`. iOS: `supabase-swift` with persistent session; launch screen checks session. Profile setup after signup on both. Anon key only in clients (RLS enforced). Service role key: server env only, used solely for `api_cache` writes.

### D6. Web UI

Ports the provided design's visual language faithfully: bg `#0a0a0f`, cards `#13131a`, border `rgba(255,255,255,0.07)`, accents blue `#3b82f6` / cyan `#22d3ee` / green / purple / orange / amber / red, Inter, bold-black headings, chips, progress rings/bars, Recharts charts, sidebar (desktop) + drawer (mobile). Pages: all 17 from the spec. PWA via `manifest.webmanifest` + icons; browser notifications with in-app fallback.

### D7. iOS app

SwiftUI, iOS 17+, tab nav (Today/Workout/Food/Progress/Settings) with secondary nav for Library/AI Plan/Muscles/Health/Tools. Dependencies via SPM: `supabase-swift`. Swift Charts for progress. UNUserNotificationCenter local notifications from reminder settings. Local JSON cache (`LocalCacheService`) for offline viewing + queued log sync (newest `updated_at` wins; never silent-delete).

**Environment constraint (labeled, not faked):** this machine is Windows — Swift/Xcode cannot compile here. Deliverable is the complete, well-structured source tree + XcodeGen `project.yml` + README with exact Mac build steps. This is the standard "clear placeholder for what can't run in this environment" per the spec's final rule.

### D8. Secrets

- `.env.local` (gitignored): real `SUPABASE_URL`, anon key, `RAPIDAPI_KEY=your_rapidapi_key_here` placeholder (user fills in), optional per-service key overrides, optional `SUPABASE_SERVICE_ROLE_KEY`.
- `.env.example` committed with placeholders only.
- iOS: `Config.plist` (gitignored) + `Config.example.plist` — contains only Supabase URL + anon key + API base URL. No RapidAPI keys anywhere client-side.

### D9. Honest-feature policy

- No fake GPS/camera rep counting — walking is manual distance/time entry; smart rep counting is a labeled "Planned" section.
- Calorie burn = MET-based local formulas + Workout Calculator API when key present, labeled as estimates.
- Safety disclaimers on profile/tools/guided pages. No medical advice.
- Landing page marketing numbers from the mock are replaced with honest feature copy.

### D10. Error handling & offline

Every external fetch: timeout, typed errors, cache fallback, friendly UI state. Web queues nothing complex (spec says "if possible") — v1 shows cached data + retry. iOS queues logs locally and syncs. Conflicts: newest `updated_at` wins, both preserved on ambiguity.

### Out of scope for v1 (labeled planned)

Camera/motion rep counting, real GPS tracking, Supabase Storage media uploads (schema-ready, UI later), web offline edit queue, FatSecret recipe *search* (FatSecret4 exposes recipe.get by id; UI takes recipe ID lookup + saved recipes).
