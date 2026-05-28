# CBS Family Business Club — Event Hub

The public-facing event hub for the Family Business Club at Columbia Business School. Reads from a shared Google Calendar, accepts public event submissions for admin approval, and writes approved events back to Google so existing subscribers stay in sync.

## Stack

- **Next.js 15 (App Router)** + TypeScript
- **Tailwind v3** + custom shadcn primitives (heavily restyled — editorial, not default)
- **Prisma 6** + Postgres (Neon recommended)
- **Auth.js v5** (Google provider, allowlisted admins; magic-link member auth in pass 2)
- **Google Calendar API** via a service account (read-only) + push notifications + 15-minute fallback cron
- **Framer Motion**, `zod`, `@vercel/og`
- Deploy target: **Vercel**

## Roles & permissions

Three tiers, all defined in `lib/roles.ts`. Anonymous visitors are a fourth implicit tier (browse, subscribe, submit-for-approval — no sign-in needed).

| Role | Browse / subscribe | Submit for approval | Create events directly | Approve submissions | Manage roles |
| --- | :---: | :---: | :---: | :---: | :---: |
| **VIEWER** (default for new sign-ins) | ✓ | ✓ | | | |
| **EDITOR** | ✓ | ✓ | ✓ | | |
| **ADMIN** | ✓ | ✓ | ✓ | ✓ | ✓ |

- `ADMIN_EMAILS` env var auto-promotes those accounts to **ADMIN** on every sign-in — your bootstrap and safety net against lockout.
- An **ADMIN** changes other people's roles at `/admin/users`. You can't demote yourself, and you can't demote anyone in `ADMIN_EMAILS` (they'd just re-promote on next sign-in — remove them from the env var first).
- Sign-in is gated to `@columbia.edu` / `@gsb.columbia.edu` accounts by default. Set `NEXT_PUBLIC_REQUIRE_CBS_EMAIL=false` to allow any Google account (the allowlist still passes regardless).
- A signed-in **VIEWER** who tries `/admin` lands on a polite `/no-access` page asking an admin to promote them.

Policy is enforced at four layers so adding new capabilities stays cheap:
- UI: `can(role, "createEvent")` toggles nav and CTAs
- Page guards: `requireCapability("approveSubmissions")` in server components
- API routes: same helper before any mutation
- DB: `submittedById` recorded on every event so audits are easy

## What's in this first pass

- Editorial site shell — typography (Fraunces serif / Inter sans), oxblood + warm-cream palette, deep-navy dark mode, custom 404, polished empty states
- **`/`** — hero, featured upcoming event, next 3, longer view, manifesto, recent archive
- **`/events`** — List / Month / Week views with a view switcher, category filter chips, monthly sticky headers
- **`/events/[slug]`** — editorial detail page with `.ics` download, Google/Outlook deep links, schema.org Event JSON-LD, on-the-fly OG image
- **`/submit`** — public submission form (zod validated, honeypot, per-email weekly cap, IP rate-limit, optional CBS-email gating)
- **`/about`**, placeholder `/speakers`, placeholder `/resources` (built in later passes)
- **`/admin`** — Google sign-in gated by `ADMIN_EMAILS`; dashboard, submissions queue with Approve / Request changes / Reject, read-only events catalog
- **`/admin/chat`** — Conversational co-pilot. Type things like "Create a mixer next Friday at 8pm" or "Approve the latest submission" and the AI calls real tools (gated by your role) to make the change. Requires `OPENAI_API_KEY`.
- Google Calendar sync — incremental `syncToken` + full-resync fallback, webhook receiver, Vercel cron at `*/15 * * * *`
- API: `/api/calendar/sync`, `/api/calendar/webhook`, `/api/submissions`, `/api/submissions/[id]/decision`, `/api/events/[slug]/ics`, `/api/og/event/[slug]`
- Sitemap + robots, security headers in `next.config.ts`

### Flagged for follow-up

- **Write-back to Google Calendar is stubbed** in `lib/google-calendar.ts → writeEvent()`. Service-account JWTs cannot create events on a personal calendar without one of:
  1. Domain-wide delegation (Workspace admin setup) — service account impersonates `GOOGLE_WRITE_USER`.
  2. OAuth — an admin signs in once with the `calendar.events` scope and we store their refresh token.
  Approving a submission today creates the local event and returns a stub Google ID. Replace `writeEvent()` once you've picked a path; nothing else in the codebase needs to change.
- RSVPs, full speaker directory, and the resource library — schema is already in place.
- Transactional email (submission confirmation, decision notification, Slack alert) — TODOs marked in the relevant routes.

## Getting started

```bash
# 1. Install
npm install

# 2. Configure env
cp .env.example .env.local
# Fill in DATABASE_URL, NEXTAUTH_SECRET, Google client + service account, ADMIN_EMAILS

# 3. Initialize the DB
npm run db:push        # for first-time setup against a fresh database
# or: npm run db:migrate

# 4. (Optional) Seed sample events so the site isn't empty
npm run db:seed

# 5. Run
npm run dev
```

Then open <http://localhost:3000>. Sign in at `/sign-in` with a Google account on the admin allowlist to reach `/admin`.

## Required env vars

| Var | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL, used by sitemap and OG metadata. |
| `NEXT_PUBLIC_DEFAULT_TZ` | Display timezone for all dates. Default `America/New_York`. |
| `NEXT_PUBLIC_REQUIRE_CBS_EMAIL` | If `false`, the submission form accepts any email. Default `true`. |
| `DATABASE_URL` | Postgres connection string (pooled for serverless). |
| `NEXTAUTH_SECRET` | `openssl rand -hex 32`. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | OAuth client for admin sign-in. Redirect URI: `https://YOUR_DOMAIN/api/auth/callback/google`. |
| `ADMIN_EMAILS` | Comma-separated allowlist of admin Google emails. |
| `GOOGLE_CALENDAR_ID` | The club's calendar ID, e.g. `abc123@group.calendar.google.com`. |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Full service-account JSON, single line or base64. |
| `GOOGLE_WEBHOOK_TOKEN` | Shared secret to authenticate calendar push notifications. |
| `CRON_SECRET` | Bearer token for `/api/calendar/sync` outside Vercel cron. |

### Google Calendar — service account setup (read)

1. Google Cloud Console → create a project (or pick yours).
2. Enable **Google Calendar API**.
3. **IAM & Admin → Service Accounts → Create**. Skip role assignment.
4. On the new account: **Keys → Add key → JSON**. Paste the full file into `GOOGLE_SERVICE_ACCOUNT_JSON` (or base64-encode and paste — both work).
5. In Google Calendar (web UI), open the club calendar settings → **Share with specific people** → add the service account's `client_email`. Permission: **See all event details** for read-only sync.
6. Copy the calendar ID from settings → **Integrate calendar** → `Calendar ID` and set `GOOGLE_CALENDAR_ID`.

### Push notifications (optional but recommended)

After deploying, trigger a one-off `watch` to subscribe to changes. A helper is exported as `watchCalendar(channelId, webhookUrl)` in `lib/google-calendar.ts`. The receiver is at `/api/calendar/webhook`. Vercel's 15-minute cron is the fallback.

### Write-back path (when you're ready)

Open `lib/google-calendar.ts`. Replace the body of `writeEvent()` with an authenticated `events.insert` call. Two production-grade options:

- **Domain-wide delegation** — in Workspace admin, grant the service-account client ID the scope `https://www.googleapis.com/auth/calendar.events`. Then build the JWT with `subject: GOOGLE_WRITE_USER`.
- **OAuth admin token** — add an admin-only flow that requests `calendar.events`, store the refresh token on the User row, and build an OAuth2 client per write.

Either way, no caller of `writeEvent()` needs to change.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Local dev server. |
| `npm run build` | Generates the Prisma client and builds the app. |
| `npm run typecheck` | TypeScript only, no emit. |
| `npm run lint` | Next.js ESLint config. |
| `npm run db:push` | Sync schema to DB without a migration (good for first install). |
| `npm run db:migrate` | Create a migration. |
| `npm run db:seed` | Seed the database with sample events for local dev. |
| `npm run db:studio` | Open Prisma Studio. |

## Project layout

```
app/
  (public)/        — public site (layout = header/footer)
    page.tsx                 home
    events/page.tsx          calendar
    events/[slug]/page.tsx   event detail
    submit/page.tsx          submission form
    submit/thank-you/page.tsx
    about/page.tsx
    speakers/page.tsx        placeholder
    resources/page.tsx       placeholder
    sign-in/page.tsx         admin Google sign-in
    not-found.tsx            custom 404
  (admin)/admin/   — gated dashboard (server-side auth check in layout)
    page.tsx                 dashboard
    submissions/page.tsx     queue
    events/page.tsx          read-only catalog
  api/
    auth/[...nextauth]/      Auth.js handlers
    calendar/sync, webhook   Google Calendar sync
    submissions, [id]/decision
    events/[slug]/ics
    og/event/[slug]          dynamic OG image
components/        — site chrome, event UI, admin actions, shadcn primitives
lib/               — db, auth, google-calendar, calendar-sync, ics, validation, format, slug, utils
prisma/            — schema + seed
```

## Design notes

- Type pairing: **Fraunces** (free, GT-Sectra-adjacent) for display + headlines, **Inter** for body. Drop `font-serif` italics in carefully — they read as voice, not decoration.
- Palette: warm cream paper (`38 30% 97%`) with a deep navy-ink primary and a single **oxblood** accent (`350 55% 32%`) for CTAs and emphasis. Dark mode runs on graphite (`220 18% 8%`) with a desaturated rose accent so the editorial weight survives.
- Category colors are restrained: terracotta / moss / plum / steel — never neon.
- Subtle grain texture on the hero, sticky month headers on the list view, asymmetric grids throughout. Motion is small and intentional (200–600ms `ease-editorial`, plus `prefers-reduced-motion` respected globally).
- Accessibility: WCAG AA contrast, keyboard-reachable filter chips and view switcher, ARIA on the calendar grids, focus-visible rings on every interactive surface.

## Accessibility & SEO

- WCAG AA contrast verified in both themes.
- Keyboard nav across the calendar, filters, and form.
- `metadata` + per-event OG images via `@vercel/og`.
- Sitemap at `/sitemap.xml`, robots at `/robots.txt`.
- `Event` schema.org JSON-LD on every detail page.
