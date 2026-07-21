# Deployment — Supabase, GitHub, Vercel

## 1. Supabase project

1. Create a project at [supabase.com](https://supabase.com) (pick a region near South Africa if available).
2. **Database** → Settings → copy:
   - **Transaction pooler** URI → `DATABASE_URL` (port `6543`, include `?pgbouncer=true`)
   - **Direct** URI → `DIRECT_URL` (port `5432`)
3. **Project Settings** → API:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` `public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Apply schema

From your machine (with `.env` filled in):

```bash
npx prisma migrate deploy
npm run db:seed   # optional — local dev sample data only, not for production
```

### Staff users (Auth)

1. Supabase Dashboard → **Authentication** → **Users** → **Add user**
2. Create email/password for each staff member (e.g. Victor, Lizelma).
3. Set `app_metadata.role` to `owner` or `viewer` (defaults to owner if omitted).
4. **Authentication** → **URL configuration** → set **Site URL** to your Vercel URL (e.g. `https://your-app.vercel.app`).
5. Add redirect URL: `https://your-app.vercel.app/auth/callback`

For local dev add:
- `http://127.0.0.1:3012/auth/callback`
- `http://localhost:3012/auth/callback`

Use **127.0.0.1** in the browser if `localhost` shows a blank page (Cursor embedded browser).

To end a trial period, reset the user’s password or disable the account in **Settings → User Administration** (superuser).

---

## 2. GitHub

```bash
git init
git add .
git commit -m "Sweet Victory mortuary app — Phase 3 cloud stack"
gh repo create sweet-victory-mortuary --private --source=. --push
```

Use a **private** repository (mortuary records are personal data).

---

## 3. Vercel

1. [vercel.com](https://vercel.com) → **Add New Project** → import your GitHub repo.
2. Framework: **Next.js** (auto-detected).
3. **Environment variables** (Production + Preview):

| Name | Value |
|------|--------|
| `DATABASE_URL` | Supabase pooler connection string |
| `DIRECT_URL` | Supabase direct connection string |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role secret (User Administration only; never expose to client) |
| `SUPERUSER_EMAILS` | Comma-separated emails with superuser access (User Administration) |

4. Deploy. The build runs `prisma migrate deploy` then `next build` (see `package.json` / `vercel.json`).

5. After first deploy, open the Vercel URL → you should see **Staff sign in**.

Auth middleware runs on Vercel (`NODE_ENV=production`); local dev skips middleware auth for faster loads — server actions still enforce permissions.

---

## 4. Brevo (Phase 4)

Not configured yet. When ready, add to Vercel env:

- `BREVO_API_KEY`
- `BREVO_SENDER_EMAIL`
- `BREVO_SENDER_NAME`

---

## Local development

1. Copy `.env.example` → `.env` and fill Supabase values.
2. `npm install`
3. `npx prisma migrate deploy`
4. `npm run db:seed` (optional)
5. `npm run dev` → http://127.0.0.1:3012 → sign in with a Supabase Auth user.

SQLite is no longer used; the app requires PostgreSQL via Supabase.
