# Sweet Victory Funeral Services — Mortuary Register

A modern, web-based replacement for the legacy "MORFUS / SVF Mortuary Services" Microsoft Access system.

**Stack:** Next.js · TypeScript · Tailwind · Prisma · **Supabase (PostgreSQL + Auth)** · Vercel · Brevo (planned)

---

## Features

- **Dashboard** — KPI cards, recent activity, missing-data alerts
- **Mortuary Register** — search/filter, paid column, book-out links
- **Capture / View-Change Deceased** — full intake form, funeral date, auto tag #
- **Book Out**, **Paid Status**, **Movements**, **Transfers**
- **Settings** — agents, undertakers, collect places, clients
- **Reports** — fridge, booked out, funeral lists, collected-by
- **Permission Letter** — print per record
- **Staff login** — Supabase Auth (email + password)

---

## Quick start (local)

1. Copy [`.env.example`](.env.example) to `.env` and fill in your **Supabase** URLs and keys (see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)).
2. Install and migrate:

```bash
npm install
npx prisma migrate deploy
npm run db:seed    # optional demo data
npm run dev
```

3. Open **http://127.0.0.1:3012/login** and sign in with a user created in Supabase → Authentication.

---

## Deploy to production

Full checklist: **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**

| Step | Service |
|------|---------|
| 1 | Create Supabase project + staff users |
| 2 | Push repo to **GitHub** (private) |
| 3 | Import repo in **Vercel**, set env vars, deploy |

**Vercel environment variables:** `DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Build command (automatic): `prisma generate && prisma migrate deploy && next build`

---

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Development server |
| `npm run build` | Migrate DB + production build |
| `npm run db:seed` | Optional sample data (local dev only) |
| `npm run db:migrate` | Create migration locally (`prisma migrate dev`) |

---

## Project layout

```
prisma/schema.prisma     # PostgreSQL schema
prisma/migrations/       # SQL migrations (run on deploy)
src/middleware.ts        # Supabase session + route protection
src/app/login/           # Staff sign-in
src/lib/supabase/        # Supabase SSR clients
docs/DEPLOYMENT.md       # Supabase + GitHub + Vercel guide
```

---

## Phase 4 (planned)

- **Brevo** — permission letter / book-out emails
- **Access import** — migrate legacy MORFUS `.mdb` data
- Funeral arrangements module, extra reports

---

## Data & privacy

Mortuary records contain personal information. Use a **private** GitHub repo, HTTPS only (Vercel), and restrict Supabase Auth users to staff.
