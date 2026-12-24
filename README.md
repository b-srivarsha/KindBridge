# KindBridge

**Give useful things where they matter.**

KindBridge is a working local in-kind donation prototype for **ForgeX · AI for Social Good**. It helps donors match reusable physical goods with current material needs at nearby community organizations. Coordinators review offers, arrange handovers and record what actually arrives.

The application uses fictional Bengaluru organizations and events. All offers, handovers and receipts are simulated. There are no payments, monetary donations or fundraising features.

## Screenshots

Production-build screenshots using fictional seed data.

<img src="docs/screenshots/homepage.jpg" alt="KindBridge homepage showing the illustrated hero and nearby organization cards" width="900">

| Organization profile | Matching and routing |
| --- | --- |
| <img src="docs/screenshots/organization-profile.jpg" alt="Organization profile with aggregate needs and review details" width="420"> | <img src="docs/screenshots/matching.jpg" alt="Editable donation allocations and handover options" width="420"> |

## The problem

Useful books, clothing and household supplies can go unused while community organizations need specific items in specific quantities. Donors need to understand what is welcome and where to take it. Coordinators need a practical way to track requests, avoid overcommitting supplies and confirm receipt.

KindBridge connects those steps in one workflow. AI can help structure a donor's description or a coordinator's request. Explicit application rules determine compatibility and quantities, and people review the results before submitting or publishing.

## Who it serves

- **Donors** discover nearby needs, review inventory, compare handovers and follow their giving history.
- **Organization coordinators** maintain aggregate requests and packages, review offers, schedule handovers and confirm receipts.
- **Demo administrators** review fictional applications and reports, manage listing publication and edit drives.

This is a hackathon prototype with shared demo personas. It is not a live donation service.

## What is implemented

| Area | Experience |
| --- | --- |
| Explore Nearby | Locality selection, optional browser location, search, category and acceptance filters, nearest-first sorting, illustrated cards and upcoming drives. |
| Organization profiles | General locality, review details, acceptance status, updated date, aggregate needs, received and reserved quantities, conditions, deadlines, packages and handover options. |
| Match my items | Natural-language interpretation or manual entry, editable inventory, missing-detail prompts and compatibility explanations. |
| Smart Donation Routing | Compare closest suitable requests, fewest handover stops and higher-priority needs. Edit or reject allocations before submitting. |
| Organization Portal | Edit organization details and requests, pause or close requests, create packages, review and approve or decline offers, schedule handovers and confirm full or partial receipt. AI-assisted request drafts require coordinator confirmation. |
| My Giving | Demo donor's pending offers, confirmed contributions, item quantities, dates, status timelines, receipt views and receipt-based milestones. |
| Donation Drives | Four fictional events with date and category filters, dedicated details and separate paper-recycling information. |
| Admin Demo | Fictional application and report reviews, listing publication, drive management and a confirmed demo reset. |
| Languages | English, Hindi and Telugu preferences, optional bilingual labels and local persistence. Core navigation, actions, fields and statuses are translated. Some secondary text and listing content remain English. |
| Design | White and warm ivory surfaces, deep teal actions, restrained marigold and terracotta accents, custom SVG illustrations and a bridge-and-parcel logo. Responsive layouts, visible focus and reduced-motion support. |

### AI contribution

The server can call a configured chat-completions provider to extract structured inventory or request drafts. The schema includes description, category, quantity, unit, condition, size, language and age suitability. Unknown details are left blank for review. Provider output is validated before it reaches the workflow.

Without provider configuration, a clearly labeled local rule-based interpreter supports a limited English vocabulary. It is **not a trained AI model**. Donors can also enter items manually. The model does not approve offers, verify organizations or decide how many items can be reserved.

### Matching and routing

The matching engine checks item category and normalized description, quantity, unit, required condition, size, language and age suitability. It excludes inactive or expired requests and organizations that are not accepting donations. Missing or incompatible required details prompt clarification.

Distances use the Haversine formula on demo coordinates or the optional browser location. They are approximate straight-line distances, not travel times. Routing uses a greedy heuristic to compare distance, shared stops and priority. It uses confirmed fictional collection points or an organization's permitted scheduled drop-off. Suggestions remain editable and cannot exceed available inventory or request capacity.

### Donation lifecycle

1. A donor submits a simulated offer after reviewing an allocation.
2. A coordinator approves or declines it. Approval reserves the remaining requested quantities.
3. The coordinator schedules an available handover arrangement.
4. The coordinator records the quantities actually received. Full and partial receipts update the request and giving history.
5. Cancellation or expiry releases the unreceived reservation. Repeating the same receipt reference returns the existing receipt without counting it again.

Quantity changes are persisted in SQLite transactions. Separate receipt references represent separate confirmations. Only confirmed receipts contribute to received totals.

## Architecture

See the [architecture notes](docs/architecture.md) for the component boundaries and data flow.

React and TypeScript provide the interface, with Vite for development and production builds. Express serves the API and built frontend. Node's built-in SQLite module persists the prototype records.

```mermaid
flowchart LR
  D[Donor] --> UI[React + TypeScript]
  C[Coordinator / demo admin] --> UI
  UI --> API[Express API]
  API --> AI[Configured AI provider or local interpreter]
  API --> E[Matching and workflow engine]
  API --> DB[(SQLite)]
  E --> DB
```

### Project structure

```text
KindBridge/
  src/                    React interface, styles, SVG illustrations and translations
  server/                 Express API, SQLite, AI integration and workflow logic
  public/                 Static assets served by Vite
  tests/                  Automated Node tests
  docs/
    architecture.md       System design and data flow
    screenshots/         Production-build screenshots
    demo-script.md       Guided walkthrough and video script
    submission.md        ForgeX submission copy
    DEPLOYMENT.md        Hosting plan and environment settings
    QA_REPORT.md         Executed QA checks
    CLAUDE_REVIEW.md     Independent review brief
    PLAN.md              Implementation milestones
  README.md
  .env.example
  package.json
```

The repository also includes the Vite and TypeScript configuration, npm lockfile, Node version file and GitHub Actions checks.

## Quick start

### Requirements

- Node.js **22.13 or newer** with npm
- A modern browser

```sh
npm ci --include=dev
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The server initializes and seeds `data/kindbridge.sqlite` on first run. No API key is required for the local demo.

For a production build:

```sh
npm run build
npm start
```

The production server serves the built `dist/` directory. The Node SQLite module may emit an experimental warning depending on the Node version.

### Configuration

Copy `.env.example` to `.env` if you want to change settings. The npm development command does not automatically load `.env`. Use Node's environment-file option:

```sh
node --env-file=.env server/dev.mjs
```

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port, default `5173`. |
| `DB_PATH` | SQLite file path, default `data/kindbridge.sqlite`. Use a separate path for an independent demo. |
| `AI_API_KEY` | Server-side provider key. Leave empty for local demo mode. |
| `AI_MODEL` | Provider model identifier. Leave empty for local demo mode. |
| `AI_BASE_URL` | Compatible API base URL, default `https://api.openai.com/v1`. |

The local database and `.env` are excluded from Git. Keep provider credentials on the server.

### Enable live AI

1. Set `AI_API_KEY` and `AI_MODEL` in the server environment or `.env`.
2. Set `AI_BASE_URL` if your provider uses a different compatible base URL.
3. Restart the server with the environment loaded.
4. Open **Match my items** and verify the AI-assisted extraction label. Review the returned fields before matching.

The integration expects a chat-completions endpoint supporting JSON responses. Provider failures produce an error and allow manual entry. Live calls may incur provider costs. The automated suite uses mocked provider responses, and a live provider call has not been verified in this workspace.

## Guided demo

1. Open **Explore Nearby**. Select a locality and open **Sakshi Children’s Home**.
2. Inspect the aggregate needs, review details and handover options.
3. Choose **Match my items**, then **Use example** and **Interpret items**.
4. Review the inventory and select **Find compatible needs**.
5. Compare routing strategies, adjust quantities if desired and submit simulated offers.
6. Open **Workspaces → Organization Portal** and select **Sakshi Children’s Home**.
7. Approve the offer, schedule a handover and confirm the quantities received.
8. Open the receipt, updated organization needs and **My Giving** to see the changes.

The mixed example may create offers for several organizations. Select each organization in the portal to review its own offers. The **Guided demo** screen provides an in-app walkthrough.

### Demo data and reset

The seed contains eight fictional organizations, 20 material requests, four drives and two packages. It includes a paused organization, an expired request and a partially fulfilled request. Dates are generated relative to the seed date in the Asia/Kolkata time zone.

To initialize an empty database, run `npm run seed`. To restore the seed and remove existing demo edits and offers, use **Admin Demo → Reset demo** and type `RESET DEMO`. The command `npm run seed -- --reset` also replaces the demo records. Reset is destructive to the selected database.

## Testing and verification

```sh
npm test
npm run build
```

At the latest run, **23 of 23 automated tests passed** and the production build passed. Tests use in-memory databases where applicable and cover compatibility, missing details, distance, expiry, quantity limits, cancellation, partial and duplicate receipts, packages, routing, provider validation and category translations.

Browser checks used an isolated database. They exercised discovery, locality sorting, profiles, extraction, missing details, allocation limits, approval, cancellation, partial receipts, history, language switching and mobile layouts. A separate localhost API check repeated a receipt reference and confirmed the quantity increased once. Drive filtering, request drafting and package submission also received smoke checks.

See [QA_REPORT.md](docs/QA_REPORT.md) for the observed results and limits of the checks.

## Privacy and limitations

- Seed data is fictional. Profiles show aggregate supply requirements and general localities. They do not contain individual child profiles, photographs or sensitive residential addresses.
- The demo uses a shared donor and selectable coordinator/admin personas. It has no real account authentication, private user accounts or verified organization onboarding. Use fictional data only.
- Demo review details describe a simulated review decision. They do not establish independent verification of a real organization.
- The local interpreter is limited to a small English vocabulary. Matching currently requires a normalized item-description match, so donors may need to edit descriptions.
- Some interface text and user-provided listing content remain English. Script fonts are loaded from Google Fonts when available, with system fallbacks.
- Routes use straight-line estimates and a greedy strategy. They do not calculate road travel or arrange real pickups.
- The SQLite setup is intended for a single prototype server. Live AI requires a configured provider and human review.
- Browser checks used viewport emulation. Physical-device testing and a full assistive-technology audit remain outstanding.

## Future improvements

For real deployment, add authenticated roles and private donor histories, verified onboarding and collection arrangements, broader localization, richer item matching, travel-aware routing and operational monitoring. Validate the experience with coordinators and assistive-technology users before handling real donations.

## ForgeX submission

**KindBridge** helps donors match reusable goods with nearby community needs. AI-assisted interpretation produces editable inventory, while deterministic rules check suitability and quantities. Coordinators approve offers and confirm simulated receipts.

See the [submission copy](docs/submission.md) for the track fit and presentation checklist.

## Demo video

Use the [three-minute script and live walkthrough](docs/demo-script.md) to present the workflow.

## Independent review

For a structured second opinion, share [CLAUDE_REVIEW.md](docs/CLAUDE_REVIEW.md) with the repository. It includes a review prompt and evidence checklist.

## Public demo deployment

The recommended hosting setup is a single Node.js web service with a persistent disk for SQLite. The application serves the frontend and API together. A static-only host cannot run the workflow engine or preserve the database.

See [DEPLOYMENT.md](docs/DEPLOYMENT.md) for Render settings, build and start commands, environment variables and demo limitations. A persistent disk requires a paid Render plan. No resources have been provisioned.

The public demo would share fictional records across visitors. It has no private accounts and is unsuitable for real donations or personal information.

## Verification of this submission

A clean local copy passed dependency installation, all 23 tests, the production build and database initialization. The production server returned HTTP 200 for the homepage, built JavaScript and `/healthz`. Its state contained eight organizations, 20 requests, four drives and two packages. The screenshots above were captured from that production build.

The GitHub Actions workflow runs tests and builds on pushes and pull requests. It has not been run on GitHub in this workspace.
