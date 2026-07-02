# FitCommand iOS

Native SwiftUI app source for the shared FitCommand platform.

This Windows workspace cannot compile Swift/Xcode projects. On macOS:

1. Install Xcode 15 or newer.
2. Install XcodeGen: `brew install xcodegen`.
3. Copy `FitnessApp/Config.example.plist` to `FitnessApp/Config.plist`.
4. Fill in the Supabase URL, anon key, and deployed web API base URL.
5. Run `xcodegen generate` from `apps/ios`.
6. Open `FitCommand.xcodeproj` and run the `FitCommand` scheme.

The iOS app uses Supabase for auth/database, calls the web app API routes for RapidAPI-backed data, schedules local notifications, and keeps a small JSON cache for offline viewing/queued logs.

Phase 1 iOS screens are source-level complete in this Windows workspace. Compile and run them on macOS with Xcode after generating the project.
