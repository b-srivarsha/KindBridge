# KindBridge architecture

## Overview

KindBridge runs as one Node.js service. Express serves the API and, in production, the Vite-built React application. SQLite stores fictional organizations, requests, packages, offers, receipts and events. Development uses Vite middleware for live frontend updates.

```mermaid
flowchart LR
  Donor[Donor] --> UI[React and TypeScript]
  Coordinator[Coordinator / demo admin] --> UI
  UI --> API[Express API]
  API --> AI[Configured AI provider or local interpreter]
  API --> Engine[Matching and workflow engine]
  API --> DB[(SQLite)]
  Engine --> DB
```

## Components

| Component | Responsibility |
| --- | --- |
| `src/main.tsx` | Application shell, discovery, locality and language preferences |
| `src/screens.tsx` | Profiles, inventory review, coordinator portal, giving history, drives and admin demo |
| `src/RoutingReview.tsx` | Route comparison and editable allocations |
| `src/ui.tsx`, `src/Art.tsx`, `src/style.css` | Shared controls, SVG illustrations and responsive styling |
| `server/ai.mjs` | Configurable chat-completions extraction and local rule-based interpretation |
| `server/engine.mjs` | Compatibility checks, distance, reservations, offer transitions and receipts |
| `server/routing.mjs` | Greedy allocation strategies for distance, stops and priority |
| `server/db.mjs` | Schema initialization, migrations, transactions and fictional seed data |
| `server/index.mjs` | API routes, production static files and health endpoint |

## Data flow

1. The donor enters inventory. The configured provider or local interpreter returns editable fields.
2. The application checks required attributes against active requests and accepting organizations.
3. Routing compares feasible allocations using available quantities and confirmed collection points or scheduled drop-offs.
4. The donor submits an offer. Coordinator approval reserves quantities in a transaction.
5. A scheduled handover can receive full or partial quantities. A receipt reference prevents the same confirmation from being counted twice.
6. Cancellation or expiry releases unreceived reservations. Confirmed receipts feed the giving timeline and request totals.

## Persistence and runtime

The server creates the SQLite schema and seeds an empty database on startup. Set `DB_PATH` to choose a different file. Existing records survive restarts when the file is on persistent storage. The prototype is designed for one service instance.

The demo uses shared personas and fictional records. It has no private donor accounts or independently verified organizations. The AI provider is optional, and provider output remains subject to human review.

See [deployment](DEPLOYMENT.md) for hosting and [QA results](QA_REPORT.md) for executed checks.
