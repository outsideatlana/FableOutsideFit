# FitCommand Phase 1 Foundation Update Design

Date: 2026-07-02
Status: Draft for user review

## Scope

Phase 1 updates the existing FitCommand product without rebuilding it. It adds the profile, body measurement, body fat, public profile, strength result, and privacy foundations needed before the larger push notification, Fitbit OAuth, and Apple Health integrations.

This phase covers:

- Editable display name on web and iOS.
- Multiple fitness goals, with 1 to 4 selected goals and one primary goal.
- Body measurements and body fat result tracking.
- Local body fat fallback formulas and clear estimate labeling.
- Public profile schema and `/u/[slug]` public web page.
- Public/private visibility controls for public profile, body fat results, and strength results.
- Saved strength tool results.
- Privacy and integrations foundation screens.

This phase does not implement real web push, APNs, Fitbit OAuth, or HealthKit sync. Those require additional credentials/platform setup and will be designed as later phases. Phase 1 can add honest settings cards showing their future connection points, but it must not fake active integrations.

## Architecture

The implementation will use a foundation-first vertical slice:

1. Add an additive Supabase migration for new profile fields and Phase 1 tables.
2. Add shared TypeScript types and pure helper functions for goals, unit conversion, and body fat formulas.
3. Add tests for pure helpers before UI implementation.
4. Build the web data layer and pages on top of the schema.
5. Mirror the same concepts in the iOS SwiftUI scaffold.

Existing navigation, styling, Supabase auth, RapidAPI wrappers, workout logging, food logging, health tools, and progress tracking stay in place.

## Database

Add to `profiles`:

- `fitness_goals jsonb not null default '[]'::jsonb`
- `primary_fitness_goal text`

Keep `fitness_goal` for backwards compatibility. New code writes both `primary_fitness_goal` and `fitness_goal` from the selected primary goal.

Create:

- `body_measurements`
- `body_fat_results`
- `public_profiles`
- `strength_results`

`body_measurements` stores private tape measurements normalized to centimeters and kilograms. `body_fat_results` stores calculated estimates and defaults `is_public` to `false`. `public_profiles` stores opt-in public profile settings and defaults `is_public` to `false`. `strength_results` stores saved calculations and defaults `is_public` to `false`.

RLS rules:

- Users can select, insert, update, and delete only their own `body_measurements`.
- Users can select, insert, update, and delete only their own `body_fat_results`.
- Public users can select `body_fat_results` only when `is_public = true`; public pages should still access them through controlled server-side reads.
- Users can manage only their own `public_profiles`.
- Public users can select `public_profiles` only when `is_public = true`.
- Users can manage only their own `strength_results`.
- Public users can select `strength_results` only when `is_public = true`.
- Body measurements are never publicly readable.

## Profile And Goals

Web setup, profile, and settings screens will support:

- Editable display name with non-empty validation.
- Success message after saving.
- Multi-select fitness goals, max 4.
- The exact error text when selecting a fifth goal: `You can choose up to 4 goals.`
- A primary goal selector limited to the selected goals.
- Goal chips on the profile page.
- Dashboard greeting and app shell user chip using the saved display name.

AI workout generation uses the primary goal because FitEngine accepts a single goal. Smart coaching and profile summaries can reference all selected goals.

iOS adds matching profile fields and goal selection to its profile setup/settings screen. Because this workspace is Windows, iOS compile verification happens later on macOS.

## Body Measurements

Web will add a Body Measurements experience reachable from:

- Profile
- Health
- Fitness Profile
- Settings

It will include:

- Add Measurement
- Save Measurement
- Calculate Body Fat
- Edit and delete measurements
- Measurement history
- Body fat trend chart
- Waist, weight, and selected body part trend chart
- Previous measurement comparison
- Short measurement guidance
- Estimate disclaimer

Required body fat inputs:

- Male US Navy: height, neck, waist
- Female US Navy: height, neck, waist, hips
- Waist-to-height ratio: height, waist
- Waist-to-hip ratio: waist, hips
- Body Adiposity Index: height, hips

Optional measurements:

- chest
- shoulders
- left and right bicep
- left and right forearm
- abdomen
- hips
- left and right thigh
- left and right calf
- wrist
- ankle

All measurement storage is normalized to metric values. The UI accepts imperial or metric based on profile preferred units and converts safely.

Disclaimer text:

`Body fat estimates from tape measurements are approximate and are not medical advice. Measurement technique, hydration, posture, and formula choice can affect results.`

The UI must avoid shame language and avoid moral labels for body fat.

## Body Fat Formulas

Local fallback formulas are implemented first:

- US Navy body fat estimate
- Waist-to-height ratio
- Waist-to-hip ratio
- Body Adiposity Index

If the Workout and Fitness Calculator API later exposes a suitable body fat endpoint, the server route can use it first and fall back to local formulas. Phase 1 may keep this as local-only unless the current wrapper already supports the endpoint cleanly.

Each saved result records:

- formula
- body fat percentage or ratio
- measurement date
- input data
- result data
- public/private status

## Public Profile

Add `/u/[slug]` on web.

Public profile defaults:

- Public profile off.
- Strength results public off.
- Body fat result public off.
- Body measurements never public.
- Imported health data never public.

Public profile can show only the user-approved fields:

- display name
- slug
- bio
- optional avatar URL
- selected goals
- current streak
- total workouts
- total reps
- total distance
- public strength results
- public body fat result
- recent achievements

The public page must not query private health, nutrition, body measurement, or workout rows directly in a way that exposes private data. Aggregates can be computed server-side and shown only when the public profile row enables that field.

## Strength Results

Strength Tools gain:

- Save Result button after calculation.
- Show on public profile toggle, default off.
- Manage saved results from Profile or Settings.
- Delete saved results.
- Toggle public/private later.

Saved result types:

- `one_rep_max`
- `strength_score`
- `heart_rate_zones`
- `pace`

Public strength cards should be achievement-style and avoid sensitive body profile details unless the user explicitly saved/published that result.

## Privacy And Settings

Settings gains:

- Privacy section
- Public Profile section
- Integrations section

Phase 1 integration cards:

- Public Profile: active settings and preview/share controls.
- Push Notifications: foundation card; real push deferred to later phase.
- Fitbit: foundation card; OAuth deferred to later phase.
- Apple Health: iOS-only import note on web; HealthKit deferred to later phase.

Privacy controls include:

- public profile on/off
- public slug
- show goals
- show streak
- show total workouts
- show total reps
- show distance
- show strength results
- show body fat result
- show achievements
- delete body measurements
- delete body fat results
- delete public profile

Deletion actions require confirmation and only affect the signed-in user's rows.

## iOS

iOS gets matching source-level additions:

- Profile edit with display name, selected goals, and primary goal.
- Body Measurements screen with grouped forms.
- Body fat estimate card.
- Measurement history list.
- Trend chart when Swift Charts is available.
- Public profile settings and preview screen.
- Strength result save/share controls in the Tools screen.
- Privacy and Integrations settings screens.

Apple Health remains labeled as native iOS-only and not active until a later HealthKit phase. Push remains local notification fallback until a later APNs phase.

## Testing

Add a lightweight test runner for the web app before production code that needs pure helper coverage.

Initial tests:

- Goal selection enforces max 4.
- Primary goal must be one of selected goals.
- Display name validation rejects empty/whitespace.
- Inch/cm and lb/kg conversion round-trip within tolerance.
- US Navy formula requires correct gender-specific inputs.
- US Navy formula returns a stable expected estimate for known sample inputs.
- Waist-to-height, waist-to-hip, and BAI handle missing inputs safely.

Verification:

- Run helper tests.
- Run `npm run build`.
- Confirm no TypeScript errors.
- Confirm public profile route renders for public profiles and hides private defaults.

iOS verification is source-level in this Windows environment. The iOS README will keep macOS build steps explicit.

## Error Handling

Profile save:

- Empty display name shows inline validation and does not write.
- More than 4 goals shows the required max-goals message.
- Failed Supabase writes show a friendly failure message and preserve form state.

Body measurements:

- Missing formula inputs show required-field guidance.
- Invalid numbers are rejected before save.
- API failure, if an API body-fat route is later used, falls back to local formulas.

Public profile:

- Duplicate or invalid slug shows inline validation.
- Disabled public profile pages return not found or a private-profile message without leaking private data.

Strength results:

- Save failure keeps the calculated result visible so the user can retry.

## Security And Privacy

No RapidAPI keys, service role keys, APNs keys, Fitbit secrets, or future encryption secrets are exposed to browser or iOS clients.

Public profile data is opt-in. Body measurements are private-only. Body fat and strength results are private unless both the individual result and the public profile visibility setting allow display.

The web app should favor server-side public profile reads for public pages so privacy filtering is centralized.

## Later Phases

Deferred from Phase 1:

- Real Web Push with service worker, Push API, VAPID keys, subscription table, and scheduler.
- APNs remote push with server-side APNs credentials.
- Fitbit OAuth, encrypted token storage, and sync jobs.
- Apple HealthKit permissions, import, and optional cloud sync.
- Imported health data deletion controls for Fitbit/Apple Health, once those import tables exist.
