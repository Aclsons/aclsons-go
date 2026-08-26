# ACL Sons Go — API + Astro Storefront + React Admin

## Overview
E-commerce platform for ACL Sons, a local grocery/spice shop in Kochi, Kerala (est. 1935). A Go JSON API backend with two separate frontend apps: an Astro storefront (static-generated, SEO-focused) and a React admin SPA.

## Stack
- **Go** (Chi router) — pure JSON REST API, no server-rendered HTML
- **SQLite** (`modernc.org/sqlite`, pure Go, no CGO)
- **Local filesystem** — file uploads on disk, served at `/uploads/*`
- **Astro + React islands** (`storefront/`) — static-generated storefront, cart state via nanostores
- **Vite + React + TanStack Router/Query + shadcn/ui** (`admin/`) — admin SPA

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
make build-all     # Go binary + storefront/dist + admin/dist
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
```

### Frontend env vars
- `storefront/.env`: `PUBLIC_API_URL=http://localhost:8080`
- `admin/.env`: `VITE_API_BASE_URL=http://localhost:8080/api/admin`

## Deploy
Caddy (`deploy/Caddyfile`) serves `storefront/dist` on the apex domain and `admin/dist` on `admin.<domain>`, reverse-proxying `/api/*` and `/uploads/*` to the Go binary on `:8080`. Content changes made in the admin panel require rebuilding `storefront/` (it's static) — there is no auto-rebuild hook yet.
