# LoadSaathi AI

A multilingual, AI-powered logistics and fleet management platform for the Indian logistics industry. LoadSaathi AI turns everyday shipment, fleet and financial operations into a conversation — managers and drivers can speak or type instructions in **English, Hindi or Kannada**, and the platform prepares a clear, confirmable action before anything is written to the database.

> **Speak. Manage. Deliver.**

## 🚀 Live Demo

[**Live Application – LoadSaathi AI**](<https://load-saathi-flow.base44.app/>)

---

## Highlights

- **Voice-first assistant** with text fallback, supporting English, Hindi and Kannada (including natural code-switching).
- **Confirmation-gated workflow** — financial and operational changes are staged as expiring pending actions with an exact read-back, then executed only after explicit confirmation.
- **Role-based access** resolved from authenticated server-side identity: org admins, managers, drivers and read-only auditors.
- **Organization isolation** enforced server-side; one organization can never see another's data.
- **Auditable & idempotent** — every executed action is logged, and replayed requests are deduplicated.
- **Manager analytics** for shipment performance, fleet utilization, expenses and outstanding collections.

## Features

### Operations

- **Shipment management** — create, assign, track and update shipments; spot delayed and pending deliveries.
- **Driver management** — driver profiles, assigned shipments, activity history.
- **Fleet management** — vehicle availability and assignment, status monitoring, breakdown reporting.
- **Expense & cash management** — record fuel and other expenses, track cash collections, manager reconciliation.
- **Vehicle issues** — report breakdowns, tyre, engine and accident issues with severity tracking.
- **Audit log** — a complete, append-only history of manual and assistant-driven actions.

### Multilingual AI Assistant

- Natural-language commands in English, Hindi and Kannada.
- Intent parsing via a server-side rule engine, augmented by the Gemini API.
- Structured logistics tools (lookup shipment/driver/vehicle, create expense/cash/issue, update shipment status, assign driver).
- **The AI never writes directly to the database.** Every operational request runs through backend validation, authorization and a confirmation gate before execution.

## Architecture

LoadSaathi AI runs as a single full-stack app on the Base44 platform.

```
src/
  routes/            File-based TanStack Start routes (pages + server routes)
    _authed/         Gated app pages (dashboard, shipments, drivers, vehicles, …)
    api/             Raw HTTP server routes
  components/        UI components (shell, dashboard, shipments, auth, presentation)
  lib/               Client hooks, contexts and server-only modules (.server.js)
    *.server.js      Server-only logic (org access, actions, demo seeding, Gemini)
base44/
  entities/          JSON-schema data models with row-level security
```

### Layers

1. **User interface** — React 19 + TanStack Start (file-based routes, server functions, server-rendered), Tailwind CSS, shadcn/ui, Recharts, lucide-react.
2. **Authentication & authorization** — Base44 Auth (email/password, Google, MFA), role-based access, organization-scoped identity resolved on the server.
3. **Server services** — TanStack Start server functions and server routes on Cloudflare Workers (`nodejs_compat`). Organization scoping, role checks, audit logging and idempotency are enforced here.
4. **AI intelligence** — Server-side intent parsing (rule engine + Gemini API). Logistics tools are registered server-side and execute only after confirmation.
5. **Data layer** — Base44 entities with row-level security (RLS) per model.

### Security model

- Organization and role are derived from the authenticated user on the server — never from the browser.
- Financial amounts are stored as **integer paise** (₹2,500 = `250000`) for exact arithmetic.
- Operational mutations are staged as `PendingAction` records with an `exactPayload`, an expiry, and an explicit confirm/cancel step.
- On confirmation, the stored payload is executed verbatim, permissions are re-checked, duplicates are blocked via `IdempotencyRecord`, and an `AuditLog` entry is written.
- Reconciliation of expenses and cash collections requires manager authorization.

## Technology Stack

| Category | Technology |
| --- | --- |
| Frontend | React 19, TanStack Start, Vite, plain JavaScript |
| UI Design | Tailwind CSS, shadcn/ui |
| Charts | Recharts |
| Icons | lucide-react |
| Forms | react-hook-form, zod |
| Backend | TanStack Start server functions & server routes on Cloudflare Workers |
| Platform / BaaS | Base44 (auth, entities, integrations, hosting) |
| Database | Base44 entities with row-level security |
| AI | Google Gemini API (server-side intent parsing) |
| Secrets | Base44 secrets (`secrets.get` from `base44:runtime`) |

## Data Model

Entities live under `base44/entities/`:

`Organization`, `Shipment`, `Delivery`, `Driver`, `Vehicle`, `Expense`, `CashCollection`, `VehicleIssue`, `AuditLog`, `PendingAction`, `IdempotencyRecord`.

Each carries row-level security rules scoped to `organizationId` and org role.

## Run locally

bash

```bash
npm ci
base44 login   # one-time per machine
base44 link    # one-time per clone
base44 dev     # local backend + app together
```

## Build and publish

bash

```bash
npm run build         # -> dist/client (assets) + dist/server (the Worker)
base44 deploy         # or publish from the Base44 builder
```

There is no `index.html`: the HTML document is rendered on the server from `src/routes/__root.jsx`.

## Environment / Secrets

This app reads secrets with `import { secrets } from "base44:runtime"` → `secrets.get("NAME")`, inside server handlers. Secrets are managed in the Base44 dashboard (Settings \> Secrets), **not** in `.env` files. See `.env.example` for the variables the app expects. **Never commit real keys.**

## Current Implementation Status

Implemented and working:

- Shipment, driver, vehicle, expense, cash collection and vehicle issue management.
- Multilingual assistant with rule-based + Gemini intent parsing, confirmation-gated actions, idempotency and audit logging.
- Role-based access, organization isolation and manager reconciliation.
- Manager dashboard analytics (shipment trend, status mix, expense mix, fleet utilization).
- Onboarding, demo data seeding, members management, audit log viewer.

Intended / not yet implemented:

- Genuine **Gemini Live** bidirectional real-time voice (the current assistant uses text and server-side Gemini parsing).
- Real-time GPS-based vehicle tracking.
- WhatsApp-based logistics notifications.
- Digital proof of delivery capture.
- Predictive vehicle maintenance and delivery delay prediction.

## License

Proprietary — © LoadSaathi AI.
