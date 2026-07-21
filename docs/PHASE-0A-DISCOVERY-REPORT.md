# Phase 0A — Existing Project Discovery Report

## Sweet Victory Mortuary Register

**Project:** Sweet Victory Funeral Services — Mortuary Register  
**Framework:** ADF v2.0 Foundation Edition adoption  
**Date:** 7 July 2026  
**Status:** Discovery complete — no code changes made during audit  
**Production URL:** https://sweetvictory1.vercel.app  
**Repository:** `Sarrol2384/sweetvictory1` (private)  
**Current branch (at audit):** `fix/ci-build-no-migrate` (PR #1 pending merge to `main`)

---

## Critical prerequisite notice

**`.cursor/rules/00_Master_Index.md` was not found** in this repository. The `.cursor/rules/` directory does not exist. No ADF v2.0 Foundation Edition rule documents are present locally.

Until those documents are added, this report is based on:

- Full codebase audit (~71 source files)
- Deployment docs, README, and proposal
- Conversation history (Phases 1–3)
- ADF-aligned expectations implied by the Phase 0A brief (governance, phased delivery, production hardening, agent architecture)

**Action required before implementation:** Provide or commit the ADF Master Index and linked rule documents so every subsequent phase can be validated against mandatory ADF rules.

---

## Executive Summary

Sweet Victory Mortuary Register is a **functional, deployed web application** replacing the legacy MORFUS / Microsoft Access mortuary system. It covers the core daily workflow for a single mortuary: capture deceased records, fridge register, book-out, paid status, movements, transfers, reports, and permission letters — with staff login via Supabase Auth.

The stack is modern and appropriate: **Next.js 15, TypeScript, Tailwind, Prisma, PostgreSQL (Supabase), Vercel**. Phases 1–3 delivered a credible MVP with cloud deployment. The app is **demo-ready and partially production-ready**, but not yet a **world-class production system** handling sensitive PII at scale.

**Strengths:** Complete core mortuary workflow, clean App Router structure, Zod validation on primary forms, branded UI, deployment runbook, PostgreSQL migration path from Access.

**Critical gaps:** Server actions lack auth verification, no RBAC or audit trail, no tests, broken lint pipeline, mobile UX limitations, no observability, legacy data not imported (~3,800 Access records), deployment pipeline incomplete (PR #1 unmerged, env/auth setup may be partial).

**Recommendation:** Approve a phased roadmap starting with **governance (ADF rules) + security hardening + deployment closure**, then **data migration + production quality**, then **Phase 4 features** (Brevo, funeral arrangements, advanced reports).

---

## Current Architecture

```
Browser (Staff)
    │
    ▼ HTTPS
Vercel ── middleware.ts (Supabase session)
    │
    ▼
Next.js App Router (RSC + Server Actions)
    │
    ├──► Supabase Auth (session cookies)
    └──► PostgreSQL via Prisma (DATABASE_URL pooler)
```

| Layer | Technology | Notes |
|-------|------------|-------|
| Frontend | Next.js 15 App Router, React 19, Tailwind | Server Components + client islands |
| API / mutations | Server Actions | No REST API layer |
| ORM | Prisma 5 | Direct Postgres via `DATABASE_URL` (pooler) |
| Auth | Supabase Auth + `@supabase/ssr` | Middleware session gate; no RLS |
| Database | Supabase PostgreSQL (`eu-north-1`) | Single migration baseline |
| Hosting | Vercel | `prisma migrate deploy` on build |
| CI | GitHub Actions | `build:ci` only — no lint/tests |
| Email | Not configured | Brevo planned Phase 4 |

**Architecture pattern:** Monolithic Next.js full-stack app with thin data layer (`src/lib/data.ts`) and action-based mutations. No separate API service, caching layer, or queue/worker.

---

## Current Features

| Feature | Route | Status |
|---------|-------|--------|
| Dashboard (KPIs, alerts) | `/` | Complete |
| Mortuary register (search/filter) | `/deceased` | Complete — no pagination |
| Capture deceased | `/deceased/new` | Complete — auto tag #, SA ID age |
| View/edit deceased + NOK | `/deceased/[id]` | Complete — single NOK in UI |
| Book out index + form | `/book-out`, `/book-out/[id]` | Complete |
| Paid status bulk toggle | `/paid` | Complete |
| Body movements log | `/movements` | Complete — last 100 |
| Internal/external transfers | `/transfers` | Complete — external book-out gap |
| Reports | `/reports` | Complete — browser print/PDF |
| Permission letter | `/reports/permission/[id]` | Complete |
| Settings CRUD | `/settings/*` | Complete — clients orphaned |
| Staff login | `/login` | Complete |
| Auth callback | `/auth/callback` | Complete |

**Not implemented (planned Phase 4+):** Brevo email, Access/MORFUS import, funeral arrangements module, roles, audit log, RLS, server-side PDF, custom domain, advanced legacy reports.

---

## Current User Journey

1. **Sign in** — Staff opens Vercel URL → `/login` → email/password (Supabase).
2. **Dashboard** — Sees bodies in fridge, today's bookings, 7-day book-outs, missing-data alerts.
3. **Capture** — "Capture New" → full intake form → auto tag number (floor 8000) → record appears in register.
4. **Register** — Search by name, ID, tag #; filter by status, undertaker, agent, paid.
5. **Daily ops** — Log movements, start/finalize transfers, toggle paid status.
6. **Book out** — Select in-fridge body → book-out form → status becomes `BOOKED_OUT`.
7. **Reports** — Generate fridge register, period book-outs, funeral lists → print/Save as PDF.
8. **Permission letter** — Per-record printable letter for undertaker/family.
9. **Settings** — Admin maintains agents, undertakers, collect places, clients (lookup lists).
10. **Sign out** — Via sidebar.

**Friction points:** No mobile nav; register table scrolls horizontally on phones; no role separation (all staff = full access); no undo for book-out in UI.

---

## Current Database Design

**8 Prisma models** in `prisma/schema.prisma`:

```
Deceased (hub) ──1:N── NextOfKin
              ──1:1── BookOut
              ──1:N── BodyMovement
              ──1:N── Transfer

Undertaker, Agent, Client, CollectPlace — standalone lookups (not FK-linked)
```

**Design characteristics:**

- String-based status enums (`IN_FRIDGE`, `BOOKED_OUT`, transfer types) — not DB-enforced
- Lookup values on `Deceased` stored as free text, not foreign keys
- `Client` model exists but is unused in deceased capture
- Cascade deletes on child records
- `tagNo` unique, auto-incremented in application code
- Timestamps: `createdAt`/`updatedAt` on main entities; no `createdBy`/`updatedBy`
- Single migration: `20260605120000_init_postgres`

**Scale:** Suitable for hundreds to low thousands of records. Dashboard loads all deceased into memory; register has no pagination.

---

## Current Security Review

| Area | Rating | Finding |
|------|--------|---------|
| Transport | Good | HTTPS via Vercel |
| Authentication | Partial | Supabase email/password; middleware protects pages |
| Session validation | Medium risk | `getSession()` in middleware — Supabase recommends `getUser()` server-side |
| Server action auth | **High risk** | No `getUser()` check in any `"use server"` action |
| Authorization (RBAC) | **Missing** | All authenticated users have full read/write |
| Database access | Medium risk | Prisma uses service credentials; no Supabase RLS |
| Input validation | Partial | Zod on deceased/book-out; raw strings on ops/settings |
| Open redirect | Medium risk | Unvalidated `?next=` in `LoginForm` and auth callback |
| Audit trail | **Missing** | No logging of who changed PII |
| Rate limiting | Missing | No brute-force protection on login |
| Secrets | Good | `.env` gitignored; only `NEXT_PUBLIC_*` client-side |
| POPIA / PII | Medium risk | Mortuary data — no encryption, retention policy, or access logs |
| CSRF | Acceptable | Next.js server action origin checks |

**Dead but dangerous code:** `deleteDeceased` and `undoBookOut` exist in `actions.ts` with no UI — callable if discovered.

---

## Current UI/UX Review

**Strengths:**

- Consistent Sweet Victory branding (maroon accent, logo, serif headings)
- Reusable UI primitives (`Button`, `Card`, `Field`, `Badge`)
- Print-optimized reports and permission letter
- Responsive grids on dashboard and forms
- Clear sidebar navigation with corrected active states

**Weaknesses:**

- Fixed 256px sidebar on all viewports — **no mobile hamburger/collapse**
- Register table `min-w-[820px]` — horizontal scroll on phones
- No loading skeletons or optimistic UI on toggles
- Error states generic; no toast/notification system
- `Client` lookup managed but never used — confusing for staff

**Accessibility (WCAG gaps):**

- No `aria-*` attributes found in `src/`
- No skip-navigation link
- Errors not linked via `aria-describedby` / `role="alert"`
- `PaidToggle` lacks `aria-pressed`
- Active nav links lack `aria-current="page"`
- Labels and `htmlFor` on forms are good; `lang="en"` set

---

## Current Performance Review

| Area | Assessment |
|------|------------|
| Page load | Acceptable for small datasets — all pages `force-dynamic` |
| Dashboard | **Poor at scale** — `getDashboardStats()` fetches entire `Deceased` table |
| Register | No pagination — full list returned |
| Movements/transfers | Capped at 100 rows |
| DB connection | Pooler (6543) for runtime — correct |
| Auth middleware | 8s timeout with cookie short-circuit on public paths — reasonable |
| Caching | None |
| Build | Prisma generate + migrate + Next build |

**Bottleneck threshold:** ~2,000–5,000 records before dashboard and register degrade noticeably.

---

## Technical Debt

1. String enums — status/types not enforced at DB level
2. Disconnected lookups — typos possible; `Client` orphaned
3. Inconsistent validation — Zod vs raw `Record<string, unknown>`
4. Duplicate `parseDate` in `actions.ts` and `ops/actions.ts`
5. Dual data access — `data.ts` vs direct Prisma in settings pages
6. Dead exports — `deleteDeceased`, `undoBookOut` unused
7. Transfer book-out inconsistency — external transfer skips `BookOut` table
8. Single NOK MVP — schema allows many; UI supports one
9. CI lint broken — `npm run lint` with no ESLint config
10. No tests — zero unit/E2E coverage
11. No observability — errors only `console.error`
12. Unmerged CI fix — `fix/ci-build-no-migrate` branch / PR #1

---

## Missing Components

| Component | Priority |
|-----------|----------|
| ADF `.cursor/rules/` governance pack | **Blocker** |
| Server action auth guards | Critical |
| RBAC / staff roles | High |
| Audit log (mutations) | High |
| Test suite + CI gates | High |
| ESLint + Prettier | Medium |
| Pagination (register, dashboard queries) | High |
| Mobile navigation | High |
| Access/MORFUS data import (~3,800 records) | High (go-live) |
| Brevo email integration | Medium |
| Sentry / error monitoring | Medium |
| Health check endpoint | Low |
| Funeral arrangements module | Medium (Phase 4) |
| Supabase RLS policies | Medium |
| Custom domain + SSL | Low (post go-live) |
| Backup/restore runbook | Medium |

---

## Opportunities for Improvement

### Quick Wins (1–3 days each)

- Merge PR #1 and verify Vercel production deploy
- Add `requireAuth()` helper to all server actions
- Validate `next` redirect to same-origin paths only
- Switch middleware to `getUser()` instead of `getSession()`
- Add ESLint + fix `npm run lint`
- Remove or wire dead actions (`deleteDeceased`, `Client` in forms)
- Add `aria-current` on sidebar active links
- Collapsible mobile sidebar

### Long-Term Improvements

- RBAC with Supabase custom claims or app-level roles table
- Full audit trail with `AuditEvent` model
- Paginated register with server-side search
- Optimized dashboard queries (aggregates, not full table scan)
- Access `.mdb` ETL pipeline with validation report
- Server-side PDF generation
- Supabase RLS as defense-in-depth
- Staging environment (Supabase branch or second project)

### WOW Opportunities

- Smart dashboard — AI-flagged missing certificates, overdue fridge days, funeral conflicts
- Voice/quick capture — mobile-friendly rapid intake for removals
- WhatsApp/SMS notifications — book-out confirmations to undertakers
- Family portal (future) — secure status lookup by reference number
- Barcode/QR tag labels — print shelf labels from tag number
- Compliance pack — one-click POPIA export/delete per record

---

## Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Unauthenticated server action abuse | Medium | Critical | Auth guards in Phase 1 |
| PII breach via over-permissive access | Medium | Critical | RBAC + audit log |
| Data loss on deploy/migrate | Low | Critical | Staging DB, backup runbook |
| Performance collapse after Access import | High | High | Pagination + query optimization before import |
| POPIA non-compliance | Medium | High | Audit, retention policy, access controls |
| Staff locked out (auth misconfig) | Medium | Medium | Documented recovery, service role scripts |
| CI green but production broken | Medium | Medium | Smoke tests post-deploy |
| ADF rules missing — inconsistent AI work | **Current** | High | Commit ADF rule pack |

---

## Recommended Architecture Improvements

1. **Auth layer** — `src/lib/auth.ts` with `requireUser()` used by every server action
2. **Repository pattern** — consolidate all Prisma access through `src/lib/data.ts`
3. **Validation layer** — Zod schemas for all actions in `src/lib/schema.ts`
4. **Audit service** — `src/lib/audit.ts` writing to `AuditEvent` on every mutation
5. **Error boundary + Sentry** — client and server error reporting

---

## Recommended Folder Structure

```
.cursor/rules/              # ADF governance (MISSING — add first)
  00_Master_Index.md
  01_*.md …

src/
  app/                      # Routes (current — keep)
  components/
    ui/                     # Primitives
    forms/                  # DeceasedForm, BookOutForm, etc.
    layout/                 # Sidebar, AppChrome
  lib/
    auth.ts                 # NEW — requireUser, roles
    audit.ts                # NEW — mutation logging
    data.ts                 # Queries only
    schema.ts               # All Zod schemas
    supabase/
    prisma.ts
    utils.ts
  types/

prisma/
  schema.prisma
  migrations/
  seed.ts

tests/                      # NEW
  unit/
  e2e/

docs/
  DEPLOYMENT.md
  RUNBOOK.md                # NEW
  ADF-ROADMAP.md            # NEW
  PHASE-0A-DISCOVERY-REPORT.md

.github/workflows/
  ci.yml                    # lint + typecheck + test + build
```

---

## Recommended Database Improvements

1. PostgreSQL enums or `CHECK` constraints for `status`, `gender`, `transferType`
2. FK lookups — `agentId`, `undertakerId`, `collectPlaceId` instead of free text
3. `AuditEvent` — `userId`, `action`, `entity`, `entityId`, `payload`, `createdAt`
4. `StaffProfile` — link Supabase `user.id` to display name and role
5. Indexes on `deceased(status)`, `deceased(tagNo)`, `deceased(fullNames)`, `deceased(funeralDate)`
6. Soft delete on `Deceased` (POPIA right to erasure workflow)
7. Wire or drop `Client` model

---

## Recommended AI Enhancements

| Enhancement | Agent / tool role |
|-------------|-------------------|
| ADF rule enforcement | Cursor project rules — every AI session follows Master Index |
| Data quality agent | Flag incomplete records on dashboard |
| Import validation agent | Validate Access ETL mappings before production import |
| Support agent (future) | Staff help bot trained on runbook — not on live PII |
| Code review agent | Bugbot on PRs — security + ADF compliance checks |

---

## Recommended Automation Opportunities

- **CI:** lint → `tsc --noEmit` → unit tests → `build:ci` on every PR
- **Deploy:** Vercel preview per PR; production on `main` merge
- **DB:** Supabase backup verification weekly
- **Import:** Scripted Access → Postgres ETL with dry-run report
- **Email:** Brevo templates triggered on book-out (Phase 4)
- **Monitoring:** Sentry alert on 5xx; uptime check on `/login`

---

## Recommended Future Agent Architecture

```
ADF Master Rules → Cursor AI Agent
                      ├── PR Review Agent
                      ├── Security Review Agent
                      └── Data Import Agent

Runtime (future):
  ├── Data Quality Alerts
  └── Staff Help Bot (no PII)
```

**Principle:** Development agents operate on code and anonymized fixtures; production agents never expose raw deceased PII to external LLMs.

---

## ADF v2.0 Gap Analysis

| ADF pillar | Expected | Current state | Gap |
|------------|----------|---------------|-----|
| **Governance** | `.cursor/rules/00_Master_Index.md` + linked rules | **Missing entirely** | **Critical** |
| **Phase 0A discovery** | Full audit before code | This report | Met |
| **Documentation** | Runbooks, architecture, deployment | README + DEPLOYMENT — no RUNBOOK | Partial |
| **Security baseline** | Auth on all mutations, RBAC, audit | Middleware only | **Major** |
| **Testing** | Unit + E2E + CI gates | None | **Major** |
| **Code quality** | Lint, format, typecheck in CI | Lint broken | Major |
| **Observability** | Error tracking, logging | console.error only | Major |
| **Accessibility** | WCAG 2.1 AA target | Partial | Major |
| **Performance** | Pagination, query optimization | Full-table scans | Major |
| **Data migration** | Legacy import plan | Deferred | Major |
| **Deployment** | Green CI/CD, env documented | PR unmerged | Partial |
| **AI agent architecture** | Defined roles | Ad hoc Cursor use | Partial |
| **Privacy / POPIA** | Audit, retention, access control | Not implemented | Major |

---

## Recommended Phase Plan

### Phase 0B — ADF Foundation (blocker)

**Duration:** 1–2 days

- Add `.cursor/rules/` with Master Index and all ADF v2.0 documents
- Commit approved roadmap (`docs/ADF-ROADMAP.md`)
- Add `RUNBOOK.md` (incidents, backups, auth recovery)

### Phase 1 — Production Closure & Security Hardening

**Duration:** 1–2 weeks

- Merge PR #1; complete Vercel + Supabase env (Production + Preview)
- Create staff users; verify auth callback URLs
- `requireUser()` on all server actions; fix open redirect
- Middleware: `getUser()` instead of `getSession()`
- ESLint + Prettier + `tsc` in CI
- Mobile collapsible sidebar
- Remove or secure dead actions
- Zod on ops/settings actions
- Sentry (or equivalent)

### Phase 2 — Data Layer & Scale

**Duration:** 2–3 weeks

- Dashboard query optimization (SQL aggregates)
- Paginated register with server-side filters
- DB indexes + enum constraints
- FK migration for lookups
- `AuditEvent` + `StaffProfile` models
- Basic RBAC (admin vs clerk)
- Unit tests + Playwright smoke tests

### Phase 3 — Legacy Migration & Go-Live

**Duration:** 2–4 weeks

- Access/MORFUS `.mdb` ETL (~3,800 records)
- Validation report + client sign-off
- Production cutover runbook
- Staff training
- Custom domain (optional)

### Phase 4 — Enhanced Features

**Duration:** 4–6 weeks

- Brevo email
- Funeral arrangements module
- Additional legacy reports
- Server-side PDF
- Supabase RLS policies
- Advanced roles and permissions

### Phase 5 — WOW & Automation

**Duration:** Ongoing

- Data quality AI alerts
- QR/barcode shelf labels
- Family status portal (scoped)
- Automated backup verification
- PR review / security agents in CI

---

## Confidence Rating

| Area | Confidence |
|------|------------|
| Codebase understanding | **95%** |
| Deployment state | **75%** |
| ADF compliance assessment | **60%** (rules documents unavailable) |
| Business requirements | **90%** |
| Legacy Access schema | **50%** |

**Overall discovery confidence: 82%**

---

## Readiness Assessment

| Dimension | Ready? | Notes |
|-----------|--------|-------|
| Demo / sales | Yes | Proposal and demo script exist |
| Staff pilot (empty DB) | Mostly | After auth + env verification |
| Production with real data | **No** | Import, audit, RBAC, pagination needed |
| POPIA-sensitive production | **No** | Audit trail and access controls required |
| ADF-governed development | **No** | Rule pack must be committed first |

---

## Project Score: 58 / 100

| Category | Weight | Score | Weighted |
|----------|--------|-------|----------|
| Feature completeness (core workflow) | 20% | 85 | 17.0 |
| Architecture & code quality | 15% | 65 | 9.8 |
| Security & compliance | 20% | 40 | 8.0 |
| UI/UX & accessibility | 10% | 60 | 6.0 |
| Performance & scalability | 10% | 45 | 4.5 |
| Testing & CI/CD | 10% | 35 | 3.5 |
| Documentation & governance | 10% | 50 | 5.0 |
| Deployment & ops | 5% | 70 | 3.5 |
| **Total** | 100% | | **58** |

**Interpretation:** Strong MVP with real business value; significant hardening required before handling production mortuary PII at scale under ADF standards.

---

## Implementation Roadmap Summary

| Phase | Focus | Outcome |
|-------|-------|---------|
| **0B** | ADF rules + roadmap approval | Governed development |
| **1** | Security + deploy closure | Safe for staff pilot |
| **2** | Scale + audit + RBAC | Production-grade data layer |
| **3** | Access import + go-live | Legacy replacement complete |
| **4** | Brevo, funeral module, PDF | Feature parity+ with MORFUS |
| **5** | AI alerts, automation, WOW | World-class differentiation |

---

## Appendix A — PR #1 / CI Investigation (7 July 2026)

### GitHub Actions (CI)

PR #1 (`fix/ci-build-no-migrate`) adds `build:ci` to `package.json` and updates `.github/workflows/ci.yml` to skip `prisma migrate deploy` in Actions (avoids connecting to `localhost:5432` with placeholder env vars).

### Vercel deployment failure

**Check:** Vercel — deployment `dpl_EYpE4kqfKY5DEKnFxsjAmujUanFn`  
**Classification:** `diffRelation=unrelated` · `flakeAssessment=unlikely` · `recommendedAction=ask`

**Root cause:** Build failed during `prisma migrate deploy`:

```
Error code: P1012
error: Environment variable not found: DIRECT_URL.
--> prisma/schema.prisma:8
```

`vercel.json` runs `prisma generate && prisma migrate deploy && next build`. Prisma requires both `DATABASE_URL` and `DIRECT_URL`; `DIRECT_URL` is not set in the Vercel project.

**Fix (no code change):** In Vercel → Project → Settings → Environment Variables (Production + Preview), add:

| Variable | Value |
|----------|--------|
| `DIRECT_URL` | Supabase **direct** connection string (port 5432) |
| `DATABASE_URL` | Supabase pooler string (port 6543) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |

Then redeploy the branch.

---

## Appendix B — Project History (Phases 1–3)

### Phase 1 — MVP

- Dashboard, mortuary register, capture/edit deceased, book-out, reports
- Auto-incrementing tag numbers, age from SA ID, Sweet Victory branding
- Initially SQLite; later migrated to PostgreSQL

### Phase 2 — Missing Legacy Features

- Book Out index, paid status, movements, transfers
- Settings CRUD (agents, undertakers, collect places, clients)
- Expanded reports, permission letter, funeral date field
- Sidebar active-state bug fix

### Phase 3 — Cloud Stack

- Prisma → PostgreSQL (Supabase)
- Supabase Auth (middleware, `/login`, `/auth/callback`)
- GitHub private repo, Vercel deployment, CI workflow
- Docs: `DEPLOYMENT.md`, `.env.example`

### Phase 4 (planned, not started)

- Brevo email
- Access/MORFUS `.mdb` import (~3,800 records)
- Funeral arrangements module
- Extra legacy reports, roles/audit, RLS, PDF export, custom domain

---

## Next Steps (awaiting approval)

1. **Provide or commit** `.cursor/rules/00_Master_Index.md` and linked ADF documents.
2. **Review and approve** this report and phased roadmap.
3. **Confirm deployment tasks:** merge PR #1, set Vercel env vars (including `DIRECT_URL`), create Supabase staff users.
4. **Only after approval** — begin Phase 0B/1 implementation.

---

*Generated from Cursor AI session — Phase 0A discovery and ADF v2.0 adoption planning.*
