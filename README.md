# SOCIALPILOT — Your Social Media. One Command Centre.

A complete, full-stack SaaS platform for creators, marketing teams, and agencies to manage multi-platform social workflows, draft copy with Google Gemini, schedule content on a drag-and-drop calendar, manage approvals, and prepare for live Stripe subscriptions and OAuth 2.0 publishing.

---

## Core Features Included

- **Marketing Landing Page** — Editorial design (warm ivory, deep charcoal, muted bronze), product preview with interactive growth chart, asymmetric feature showcase, 6-platform matrix, 3-tier pricing plans (Creator / Growth / Agency), sample testimonials (clearly labelled), and FAQ accordion.
- **Full-Stack Authentication & Server Database** — Built-in Express backend (`server.ts` + `server/store.ts`) using **`crypto.scryptSync`** password hashing, timing-safe comparison, **server-verified Bearer session tokens** (held in memory only), atomic JSON database persistence (`data/socialpilot-db.json`), and isolated per-user workspace snapshots.
- **Interactive Command Centre Dashboard** — Live connection counts, workspace post metrics, audience growth charts (clearly labelled sample data until OAuth insights connect), upcoming queue, and recent activity.
- **Post Creation Studio** — Caption editor, character limits per network, hashtag collection inserter, image/video upload previews, realistic platform-specific feed previews (Instagram, Facebook, TikTok, YouTube, LinkedIn, X), timezone-aware scheduling, and honest `POST /api/publish` integration gate.
- **Drag-and-Drop Content Calendar** — Monthly, weekly, and daily views with HTML5 drag-and-drop rescheduling, status/platform filters, and **CSV calendar export**.
- **Server-Side Google Gemini AI Suite**
  - **AI Caption Studio** (`/api/gemini/captions`): Generate, rewrite, hooks, hashtag clusters, CTAs, and platform-specific variations with one-click copy and Composer handoff.
  - **Hashtag Discovery** (`/api/gemini/hashtags`): 3 thematic hashtag groups (no fabricated popularity scores), favourites, reusable collections, and clipboard copy.
  - **AI Content Strategist** (`/api/gemini/strategist`): Ideas, weekly plans, recommended formats, posting strategy, campaign concepts, full calendar drafts, and **CSV/TXT performance report analysis** with one-click *Add Draft to Calendar*.
- **Stripe Subscription Checkout & Webhooks** — Real server routes (`POST /api/billing/create-checkout-session`, `GET /api/billing/status`, `POST /api/billing/webhook` with raw-body **HMAC-SHA256 `Stripe-Signature` verification**) ready to activate paid tiers by adding Stripe env vars.
- **Social Platform OAuth 2.0 Architecture** — Ready PKCE + CSRF-state routes (`GET /api/oauth/:platform/start`, `GET /api/oauth/:platform/callback`, `DELETE /api/oauth/:platform/disconnect`) and **AES-256-GCM encrypted token vault** for Instagram, Facebook, TikTok, YouTube, LinkedIn, and X.
- **Team Collaboration & Approvals** — Role permissions (Owner, Admin, Editor, Reviewer, Viewer), shared content approval queue with comments/revisions, collaborator invitations, and assigned task board.
- **Productivity Extras** — `⌘K` / `Ctrl+K` Quick Jump Command Palette, React ErrorBoundary, workspace **JSON Backup & Restore**, CSV exports for calendar and analytics, and live server readiness diagnostics in Settings.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Recharts, Lucide Icons
- **Backend:** Express 4, Node 22+, `@google/genai` (Interactions API), Zod validation
- **Security:** `scrypt` salted password hashes, `AES-256-GCM` OAuth token encryption, in-memory Bearer sessions, HMAC-SHA256 Stripe webhook verification, strict server-side secret isolation

---

## Quick Start

```bash
npm install
cp .env.example .env
# Add GEMINI_API_KEY in .env
npm run dev
```

Build for production:

```bash
npm run build
NODE_ENV=production node server.ts
```

---

## Environment Variables (`.env.example`)

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Required for server-side Gemini AI endpoints |
| `APP_URL` | Public HTTPS URL for OAuth callbacks & Stripe redirects |
| `TOKEN_ENCRYPTION_KEY` | 64-char hex key (`openssl rand -hex 32`) for persistent AES-256-GCM token encryption |
| `STRIPE_SECRET_KEY` | Activates real Stripe Checkout sessions |
| `STRIPE_WEBHOOK_SECRET` | Verifies `checkout.session.completed` & subscription cancellation webhooks |
| `STRIPE_PRICE_*` | Monthly/annual Stripe Price IDs for `CREATOR`, `GROWTH`, and `AGENCY` |
| `INSTAGRAM_*`, `FACEBOOK_*`, `TIKTOK_*`, `YOUTUBE_*`, `LINKEDIN_*`, `X_*` | Official developer app credentials for OAuth 2.0 channel connections |

---

## Marketplace Buyer Handoff Checklist

1. Transfer the repository (ensure `.env` and `data/` are excluded — already ignored by `.gitignore`).
2. Deploy to Cloud Run, Railway, Fly.io, or Render with Node 22+ and HTTPS.
3. Configure `GEMINI_API_KEY`, `APP_URL`, and `TOKEN_ENCRYPTION_KEY` in the host's secret manager.
4. *(Optional for live cloud scale)* Swap `server/store.ts` with PostgreSQL/Supabase/Firebase Firestore — all persistence routes are isolated inside that single module.
5. *(Optional for live billing)* Add Stripe Price IDs and register webhook URL `https://<your-domain>/api/billing/webhook`.
6. *(Optional for live social publishing)* Register OAuth apps with each social network using redirect URI `https://<your-domain>/api/oauth/<platform>/callback` and implement the approved platform media-upload adapter inside `POST /api/publish`.

---

## Transparency Notice

- Sample analytics charts, dashboard preview figures, and marketing testimonials are explicitly labelled as **Sample Data** until live social platform insights APIs are connected.
- Accounts never falsely appear connected and posts never falsely claim to be published without real OAuth tokens and approved platform API permissions.
