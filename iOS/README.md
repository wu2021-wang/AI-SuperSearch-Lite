# iOS App

The native iOS client will be implemented with SwiftUI.

## Initial structure
- App entry and navigation shell
- Team/query selection
- Search and collection task view
- Results and source-audit view
- Local saved collections
- CSV / JSON / XLSX export

## Constraints
- Use URLSession for network requests and WKWebView only when a public page requires browser rendering.
- Keep provider-specific code behind adapters.
- iOS background execution is system-controlled; do not promise continuous collection while the app is suspended.
- Do not embed private API keys in the app bundle.

The first commit establishes the implementation plan. Native build and signing require Xcode on macOS or a compatible build service.
