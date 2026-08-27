# ACL Sons Go — API + Astro Storefront + React Admin

## Overview
E-commerce platform for ACL Sons, a local grocery/spice shop in Kochi, Kerala (est. 1935). A Go JSON API backend with two separate frontend apps: an Astro storefront (SSR, SEO-focused) and a React admin SPA. Everything runs on a single VM (not serverless), so the storefront hits the live API on every request rather than baking content in at build time — admin panel changes (products, CMS content) show up immediately, no rebuild step, matching the original single-binary project's "instant live changes" philosophy.

## Stack
- **Go** (Chi router) — pure JSON REST API, no server-rendered HTML
- **SQLite** (`modernc.org/sqlite`, pure Go, no CGO)
- **Local filesystem** — file uploads on disk, served at `/uploads/*`
- **Astro (SSR, `@astrojs/node`) + React islands** (`storefront/`) — server-rendered on every request, cart state via a plain `localStorage` + `CustomEvent` store (`src/stores/cartStore.ts`)
- **Vite + React + TanStack Router/Query + shadcn-style components** (`admin/`) — admin SPA

## Directory Structure
```
cmd/server/main.go                 Entry point, route table
internal/config/                    Config from .env
internal/database/                  SQLite connection + migration runner
internal/models/                    Go structs for DB tables (sql.Null* fields)
internal/services/                  Business logic layer (headless, no HTTP)
internal/handlers/api/dto/          Response DTOs — converts models to clean JSON (camelCase)
internal/handlers/api/public/       Public API handlers (home, products, checkout, contact)
internal/handlers/api/admin/        Admin API handlers (auth, CRUD for everything)
internal/middleware/                Auth (JWT+session), CSRF, security headers, gzip
internal/utils/                     Paise, slug, validation, JSON response helpers
migrations/                         Numbered SQL migration files
uploads/                            User uploads (not in git)
deploy/                             systemd, Caddy, backup script
storefront/                         Astro app — separate npm project
admin/                              Vite/React app — separate npm project
bruno/                              Bruno API collection — every route documented, see bruno/README.md
```

## How to Run

### Development (3 processes)
```bash
make dev          # Go API on :8080
make storefront   # Astro dev server on :4321 (cd storefront && npm run dev)
make admin        # Vite dev server on :5173 (cd admin && npm run dev)
```
Run each in its own terminal — `make dev-all` just prints the commands.

### Build
```bash
make build-all         # Go binary + storefront/dist (SSR) + admin/dist (static)
make storefront-start  # Run the storefront's production SSR server (after build-all)
```

### Migrations
Migrations auto-apply on API server startup. To add one:
1. Create `migrations/NNNN_description.sql`
2. Restart the Go server — it applies new migrations automatically

## Git Rules
- Concise, lowercase commit messages (e.g., "fix product image loading")
- **NEVER** add Co-Authored-By lines
- **NEVER** mention Claude, AI, or any AI assistant
- Never commit `.env`, `data/`, `uploads/`, `storefront/dist`, `admin/dist`, `node_modules`

## Key Patterns

### API shape
- All JSON uses **camelCase** field names (see `internal/handlers/api/dto/dto.go`).
- Models use `sql.NullString`/`sql.NullInt64`; DTOs convert these to `*string`/`*int64` (nil when absent) via `utils.NullStr`/`utils.NullInt`. Never expose raw models over the API — always go through a DTO.
- Errors: `{"error": "message"}` via `utils.WriteError`. Successes via `utils.WriteJSON`.
- Auth failures return `401 {"error":"unauthorized"}` JSON (not a redirect) — the frontend handles routing to `/login`.

### Auth
- JWT in an httpOnly `token` cookie (8h cookie lifetime, 24h sliding-window session tracked in `admin_sessions`, 30d JWT expiry — the DB session is what actually governs logout timing).
- CSRF: double-submit cookie. `csrf_token` (non-httpOnly, readable by JS) is set on the first authenticated request; mutating requests (POST/PUT/DELETE) must echo it back as an `X-CSRF-Token` header.
- Frontends must use `credentials: 'include'` on every fetch. CORS is locked to `CORS_ALLOWED_ORIGINS` (env, comma-separated).

### Roles & user management
Three roles, enforced in app code (`services.RoleSuperAdmin/RoleAdmin/RoleEditor`, `middleware.RequireRole`), not a DB constraint:
- `super_admin` — everything, including `/admin/users` (invite, role changes, deactivate/reactivate). At least one active super_admin is always required — the service layer refuses to demote or deactivate the last one.
- `admin` — dashboard, products, categories, orders, contact inbox, CMS.
- `editor` — CMS only (hero slides, FAQ, testimonials) + uploads. Their admin-SPA landing page is `/cms/hero`, not `/` (the dashboard 403s for them).

New users are created via **invite**, not self-signup: `POST /admin/users/invite` generates a random temp password, emails it (`EmailService.SendAdminInvite`), and sets `must_reset_password=1`. That flag rides in the JWT claims and is enforced by `middleware.RequirePasswordSet` on every route except `/auth/{me,logout,set-initial-password,change-password}` — a 403 `password_reset_required` gates the rest of the API until they complete `POST /admin/auth/set-initial-password`, which re-issues the session. The admin SPA mirrors this with a `/reset-password` route the `_authenticated` layout redirects into.

### Audit Fields
All mutable tables have `created_at`, `created_by`, `updated_at`, `updated_by`.
Every service write method accepts `actorID int64` for audit trail.
Customer-created records (orders) have NULL `created_by`.

### Money in Paise
All prices stored as INTEGER in paise (1 rupee = 100 paise) **and returned as paise over the API**. Frontends convert to rupees for display (`paise / 100`) and back for input (`Math.round(rupees * 100)`). Never use floats for money server-side. Use `utils.PaiseToRupees()`/`utils.RupeesToPaise()`/`utils.FormatRupeesWithSymbol()` on the Go side where needed (notifications).

### Slugs
Generated from names: lowercase, hyphenated, alphanumeric only. Used for category URLs (`/products?category={slug}`).

## Business Rules
- Delivery limited to pincodes 682030-682033 (Kochi)
- Delivery fee: Rs.50 (5000 paise), pickup is free
- Payment: Cash on delivery only
- Order types: `pickup` or `delivery`
- Order statuses:
  - Pickup: pending → ready → completed (or canceled)
  - Delivery: pending → accepted → completed (or rejected/canceled)

## Environment Variables (Go API — `.env`)
```
PORT=8080
DATABASE_PATH=./data/aclsons.db
UPLOAD_DIR=./uploads
BASE_URL=http://localhost:8080
CORS_ALLOWED_ORIGINS=http://localhost:4321,http://localhost:5173
JWT_SECRET=<random-string>
RESEND_API_KEY=<resend-key>
TWILIO_ACCOUNT_SID=<twilio-sid>
TWILIO_AUTH_TOKEN=<twilio-token>
TWILIO_WHATSAPP_FROM=<whatsapp-number>
ADMIN_SEED_EMAIL=admin@aclsons.com
ADMIN_SEED_PASSWORD=changeme
ADMIN_URL=http://localhost:5173
```
`ADMIN_URL` is the admin SPA's own origin — used to build the sign-in link in invite emails and the "View Order" link in order-notification emails (not the API's own `BASE_URL`).

### Frontend env vars
- `storefront/.env`: `PUBLIC_API_URL=http://localhost:8080`
- `admin/.env`: `VITE_API_BASE_URL=http://localhost:8080/api/admin`

## Deploy
Caddy (`deploy/Caddyfile`) reverse-proxies the apex domain to the storefront's SSR Node process on `:4321` (systemd unit: `deploy/aclsons-storefront.service`, `node dist/server/entry.mjs`), proxies `/api/*` and `/uploads/*` to the Go binary on `:8080`, and serves `admin/dist` as a static SPA on `admin.<domain>`. Three long-running processes total: Go API, storefront SSR server, and Caddy. Admin-panel content changes are visible on the next storefront page load — no rebuild or restart needed.
