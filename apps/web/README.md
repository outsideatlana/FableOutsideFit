# FitCommand Web

Next.js App Router web app for FitCommand.

## Vercel Deployment

Recommended Vercel project settings:

| Setting | Value |
| --- | --- |
| Framework Preset | Next.js |
| Root Directory | `apps/web` |
| Install Command | `npm install` |
| Build Command | `npm run build` |
| Output Directory | Blank/default. Do not set `public`. |
| Node.js Version | `22.x` |

The project includes `vercel.json` for the `apps/web` root-directory setup. If you import the repository from Vercel, choose `apps/web` as the project root. Do not configure an output directory for this Next.js app; Vercel's Next.js preset handles the build output automatically.

## Environment Variables

Set these in Vercel Project Settings -> Environment Variables for Production and Preview:

Required:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Optional but recommended:

- `SUPABASE_SERVICE_ROLE_KEY`: enables shared API response caching in the `api_cache` table. If omitted, the app falls back to per-instance memory cache.
- `RAPIDAPI_KEY`: enables external ExerciseDB, nutrition, FitEngine, muscle visualizer, and fitness calculator integrations.

Optional per-service RapidAPI overrides:

- `RAPIDAPI_EXERCISEDB_ASCEND_KEY`
- `RAPIDAPI_MUSCLE_VISUALIZER_KEY`
- `RAPIDAPI_FITENGINE_KEY`
- `RAPIDAPI_MYFITNESSPAL_KEY`
- `RAPIDAPI_API_NINJAS_NUTRITION_KEY`
- `RAPIDAPI_FATSECRET_KEY`
- `RAPIDAPI_WORKOUT_CALCULATOR_KEY`
- `RAPIDAPI_NUTRITION_CALCULATOR_KEY`
- `RAPIDAPI_EXERCISEDB_LEGACY_KEY`

Do not put server-side keys in `NEXT_PUBLIC_*` variables.

## Supabase Deployment Checklist

1. Apply migrations in `supabase/migrations` in filename order before sending production users to the deployment.
2. In Supabase Auth settings, add the Vercel production URL and preview URL pattern to allowed redirect URLs.
3. Confirm RLS is enabled for Phase 1 tables before enabling public profile sharing.

## Local Verification

From `apps/web`:

```powershell
npm install
npm run test
npm run build
```

For Vercel CLI validation after linking the project:

```powershell
vercel pull --yes --environment=preview
vercel build
```
