# Web Beta Test Plan

## Manual smoke tests
1. Open `Web/index.html` through a static web host or local HTTP server.
2. Search a common term with both sources enabled.
3. Confirm Wikipedia and Crossref results are labeled separately.
4. Disable one provider and search again.
5. Simulate a provider/network failure; verify the other provider's results still render and the failure is reported.
6. Save one result, refresh the page, and confirm it remains in the same browser.
7. Export current results and saved results as CSV; verify headers, source URL, and collection timestamp.
8. Remove one saved result and clear the saved list.
9. Test empty query and no-provider-selected validation.
10. Test on a narrow mobile viewport.

## Release gate
Do not call this production-ready until:
- Automated tests cover normalization, deduplication, storage, and CSV escaping.
- Supported browser/device matrix is documented.
- Provider rate limits and attribution obligations are reviewed.
- Accessibility and security checks are completed.
- The NBA module has independent source-level validation and a repeatable fixture-based test suite.

## Current verification boundary
Repository file writes and reads have been verified through GitHub. The web application has not yet been executed in a real browser in this development session. The manual smoke tests above remain outstanding.
