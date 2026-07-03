# FitCommand

FitCommand is a fitness, workout, nutrition, and health tracking platform.

## Web App

The deployable Next.js web app lives in `apps/web`.

For Vercel, import this repository and set the project Root Directory to:

```text
apps/web
```

Deployment settings, required environment variables, and Supabase checklist are documented in `apps/web/README.md`.

## Database

Supabase migrations live in `supabase/migrations` and should be applied in filename order before production traffic is sent to the app.

## iOS

The SwiftUI source lives in `apps/ios` and must be built on macOS with Xcode.
