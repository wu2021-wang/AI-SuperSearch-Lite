# iOS Prototype

## Implemented source
`Sources/SuperSearchLiteApp.swift` contains an initial SwiftUI app prototype with:
- Parallel public-source queries to Wikipedia and Crossref.
- Search result display with source links.
- Local saved records using UserDefaults.
- CSV export through the iOS share sheet.

## Build status
This repository currently contains Swift source files, not a complete generated Xcode project. The app has not yet been compiled, signed, or tested on a physical iPhone. Create an iOS App project in Xcode, add the source file, set the deployment target to iOS 16 or later, then build and test.

## Known limitations
- Provider errors are not yet surfaced with per-provider diagnostics in the native client.
- No NBA schedule, game-log, or injury collection is implemented in the native app.
- No cross-device synchronization.
- iOS background execution is controlled by the operating system.
