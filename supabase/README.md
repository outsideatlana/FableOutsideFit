# FitCommand Supabase

This folder contains the reproducible database migration for the shared web and iOS backend.

Apply `migrations/20260702170000_initial_fitcommand_schema.sql` in the Supabase SQL editor or through the Supabase CLI on a machine with the CLI installed. The migration creates the 15 application tables, auth profile trigger, updated-at triggers, indexes, grants, and RLS policies.

Apply migrations in filename order. Phase 1 adds profile goals, body measurements, public profiles, and saved strength results in `migrations/20260702183000_phase_1_foundation.sql`.

`api_cache` intentionally has RLS enabled and no client policies. Only the server-side Next.js wrapper should access it with `SUPABASE_SERVICE_ROLE_KEY`.
