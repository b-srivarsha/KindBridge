# KindBridge QA report

## Executed checks

- `npm test` passed 23 of 23 tests. The suite covers extraction validation, compatibility, distance, expiry, quantity limits, routing, approvals, cancellation, partial receipts, duplicate receipt references and category translations.
- `npm run build` passed TypeScript checking and the Vite production build.
- Browser checks used a separate SQLite database on localhost:5174. The normal workspace database was left untouched.

| Area | Observed result |
| --- | --- |
| Homepage and sorting | Changed Indiranagar to Jayanagar. Aarohan Elder Care moved to the first position at 0 km. Search with no results and the elderly-care filter behaved as expected. |
| Profiles | Opened an organization profile and inspected its review details, needs, quantities and actions. |
| Extraction | Used the example and entered “12 Hindi storybooks”. The local interpreter left condition unknown. |
| Missing details and compatibility | Matching asked for condition and offered no allocation until it was supplied. Selecting Good produced a compatible request. |
| Allocation limits | Entered 13 for an inventory of 12. The UI showed an error and disabled submission. Automated tests also checked server-side limits. |
| Routing | Switched to the fewest-stops strategy and submitted mixed simulated offers. |
| Approval and cancellation | Approved and scheduled a simulated offer. Cancelled a separate submitted offer and later cancelled the remainder of a partially received offer. |
| Partial receipt | Confirmed 5 of 12 storybooks and zero notebooks. The receipt showed 5 received; the profile and history reflected the partial quantities. |
| Duplicate prevention | Replayed an identical receipt reference against the isolated API. Both responses returned receipt 3, with one receipt and a quantity increase of one. |
| Giving history | Saw the partial receipt, pending offers and cancelled offers in the timeline. |
| Languages | Switched English to Hindi with Telugu secondary labels, then to Telugu primary. A new browser tab retained the preference. |
| Responsive layouts | Inspected the mobile screenshot at 390 px and checked document width at 390, 768 and 320 px. No horizontal overflow was observed in the checked views. |
| Additional smoke checks | Filtered to paper recycling and opened its details. Generated and published a local request draft, paused and resumed it, and submitted a prefilled package. Opened the admin screen. |

## Fixes

Discovery category options and drive category badges were still in English after switching languages. They now use the structured translations. Added a regression test for category translations. Also translated additional navigation, location and page labels.

## Remaining limitations

- Live AI was covered with mocked provider responses. No real provider credentials were supplied for a live call.
- Some secondary text and fictional listing content remain in English.
- Mobile checks used browser viewport emulation, not physical devices. No full screen-reader or assistive-technology audit was performed.
- Browser checks sampled profiles and admin screens. Admin review, reset and every editor action were not exhaustively exercised.
- Receipt retries are idempotent for the same reference. Separate references represent separate confirmations.
- All donations and handovers are simulated.
