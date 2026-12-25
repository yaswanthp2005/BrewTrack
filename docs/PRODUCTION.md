# BrewTrack — Production readiness report

Internal production deployment guide for BrewTrack (Supabase-backed, no mock data in production builds).

## 1. Completed features

### Settings
- **Profile management**: view (`/profile`) and edit display name (`/profile/edit`).
- **Settings hub** (`/settings`): account, administration, and session controls.
- **User management** (`/settings/users`): list/search users, update name, role, and active status (admin).
- **Role management**: enforced in UI and database (`enforce_profile_role_change` trigger).
- **Location management**: existing `/locations` linked from settings.
- **Machine models** (`/settings/models`): CRUD for brands/models and default intervals.
- **Cleaning checklists** (`/settings/checklists`): admin checklist configuration.
- **Cleaning frequency** (`/cleaning-schedules`): model defaults and machine overrides (existing).
- **Notification preferences** (`/settings/notifications`): per-type in-app visibility.
- **Application settings** (`/settings/application`): organization name, support email, timezone.

### Reports (admin, `/reports`)
- Machine inventory, cleaning history, maintenance, issues, location summary, downtime.
- Filters: date range, location, machine, status (where applicable).
- **CSV** download and **PDF** via print-to-PDF in a new window.

### Audit logging
- Table `audit_logs` with RLS (admin read-only; no client writes).
- Triggers for machines, cleaning logs, maintenance records, issues, profile/role changes.
- Admin UI: `/settings/audit`.

### Mobile & PWA
- Existing safe-area padding, bottom nav, overflow-x hidden on shell.
- Thumb-friendly `min-h-11` controls on new admin surfaces.
- Web app manifest (`public/manifest.webmanifest`) — installable; **no offline submission** or service worker cache for mutations.

### Performance
- **Lazy-loaded** feature routes with `React.Suspense`.
- Image compression before cleaning/issue/maintenance photo uploads.
- TanStack Query defaults unchanged (`staleTime: 60s`).
- Report/audit indexes in SQL patch.

### Testing
- Run locally:
  ```bash
  npm run build
  npm run lint
  npm test
  ```
- Manual checklist: auth, RBAC, machines/QR, cleaning logs & schedules, issues, maintenance, notifications, dashboard (against real Supabase).

## 2. Remaining work

| Area | Notes |
|------|--------|
| User invites | Invite via Supabase Auth dashboard; no in-app invite email yet. |
| Notification prefs vs automation | Server-side notification jobs do not skip disabled types; in-app list is filtered. |
| PNG PWA icons | Manifest uses SVG; add `192`/`512` PNGs for broader install UX if needed. |
| E2E tests | Only unit tests (`permissions`, QR parse); add Playwright/Cypress for critical flows. |
| Email/push | In-app notifications only. |

## 3. Environment variables

Copy `.env.example` to `.env`:

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_SUPABASE_URL` | Yes | Project URL from Supabase API settings. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes | Publishable (`sb_publishable_...`) or legacy anon JWT. |
| `VITE_SUPABASE_ANON_KEY` | Alternative | Legacy name for anon key. |
| `VITE_APP_PUBLIC_URL` | Production QR | Public origin for machine QR links (e.g. `https://brewtrack.company.com`). |

Never put `service_role` keys in the frontend.

## 4. Supabase configuration

1. **Auth**: Disable public sign-up; invite users. Set Site URL and redirect URLs to your app origin and `/update-password`.
2. **API keys**: Use publishable/anon key in the Vite app only.
3. **Storage**: Buckets `cleaning-photos`, `issue-photos`, `maintenance-photos` with policies from prior patches.
4. **Scheduled jobs** (optional): `run_scheduled_brewtrack_jobs()` via pg_cron or external cron if notifications automation patch is applied.
5. **First admin**: After first login, `UPDATE public.profiles SET role = 'admin' WHERE email = 'you@company.com';`

## 5. Database migrations

Run in order in the SQL Editor (greenfield: use `database/brewtrack-schema.sql` first):

1. `database/brewtrack-schema.sql`
2. `database/patches/locations-admin-select.sql`
3. `database/patches/cleaning-management.sql`
4. `database/patches/maintenance-issues.sql`
5. `database/patches/notifications-automation.sql`
6. `database/patches/dashboard-analytics.sql`
7. `database/patches/production-settings-reports-audit.sql` **(new)**

Regenerate types after schema changes (optional):

```bash
supabase gen types typescript --project-id <ref> -o src/types/database.ts
```

## 6. Deployment instructions

1. Apply all SQL patches to the production Supabase project.
2. Set production `.env` / host env vars (`VITE_*`) on your CI or static host.
3. Build: `npm ci && npm run build` — output is `dist/`.
4. Host `dist/` on any static host (Vercel, Netlify, S3+CloudFront, nginx).
5. Configure SPA fallback: all routes → `index.html`.
6. Set `VITE_APP_PUBLIC_URL` to the deployed HTTPS origin before building for production QR codes.
7. Smoke-test: login, dashboard, machine list, scan, one cleaning log, reports CSV export, settings save.

---

*BrewTrack uses live Supabase data in production; do not enable mock providers in `import.meta.env.PROD`.*