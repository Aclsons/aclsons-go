# Deploying to a VM

This app runs as three long-running processes on a single VM — no serverless,
no container orchestration. Caddy sits in front and reverse-proxies to the
other two.

| Process | What | Port | Managed by |
|---|---|---|---|
| Go API | `cmd/server` binary, SQLite | `:8080` (localhost only) | systemd (`aclsons.service`) |
| Storefront | Astro SSR (`@astrojs/node`), hits the API on every request | `:4321` (localhost only) | systemd (`aclsons-storefront.service`) |
| Admin panel | Static Vite/React build | — (served by Caddy directly) | Caddy |
| Caddy | Reverse proxy + TLS termination | `:80`/`:443` (public) | systemd (installed with Caddy) |

The storefront is server-rendered and calls the API on every request instead
of being statically built — this VM isn't serverless, so there's no cost
reason to avoid the extra hit, and it means admin panel changes (products,
CMS content) go live immediately with no rebuild step.

All deploy config referenced below already exists in this repo under
`deploy/`: `aclsons.service`, `aclsons-storefront.service`, `Caddyfile`,
`backup.sh`.

## Prerequisites

On the VM:

- **Go 1.25+** (matches `go.mod`)
- **Node.js 22.12+** (the storefront's `package.json` requires it; use the
  same version for the admin build)
- **Caddy** ([official install docs](https://caddyserver.com/docs/install) —
  it handles Let's Encrypt TLS automatically, no manual cert setup)
- **sqlite3** CLI (only needed for `deploy/backup.sh`)
- **git**

This app has no external database, cache, or queue to provision — SQLite is
a single file, uploads are local disk.

## 1. Initial server setup

Create a dedicated non-root user and the app directory — the systemd units
in `deploy/` already assume this exact user and path:

```bash
sudo useradd --system --create-home --shell /usr/sbin/nologin aclsons
sudo mkdir -p /opt/aclsons
sudo chown aclsons:aclsons /opt/aclsons
```

## 2. Get the code onto the VM

```bash
sudo -u aclsons git clone <your-repo-url> /opt/aclsons
cd /opt/aclsons
```

(Or `rsync` a working copy if you're not deploying straight from git.)

## 3. Configure environment

### Backend — `/opt/aclsons/.env`

Copy the example and fill in real values:

```bash
sudo -u aclsons cp .env.example .env
sudo -u aclsons nano .env
```

```
PORT=8080
DATABASE_PATH=./data/aclsons.db
UPLOAD_DIR=./uploads
BASE_URL=https://aclsons.com
ADMIN_URL=https://admin.aclsons.com

CORS_ALLOWED_ORIGINS=https://aclsons.com,https://admin.aclsons.com

JWT_SECRET=<generate a long random string — openssl rand -hex 32>

RESEND_API_KEY=<resend key, for order/contact/invite emails>
TWILIO_ACCOUNT_SID=<optional, WhatsApp order notifications>
TWILIO_AUTH_TOKEN=<optional>
TWILIO_WHATSAPP_FROM=<optional>

ADMIN_SEED_EMAIL=admin@aclsons.com
ADMIN_SEED_PASSWORD=changeme
```

**Must change from the defaults**: `JWT_SECRET` (sessions are forgeable
otherwise), `CORS_ALLOWED_ORIGINS` (must be your real domains — the API
rejects credentialed requests from anywhere not on this list), `BASE_URL`
and `ADMIN_URL` (used to build links in emails). `RESEND_API_KEY` is
required for order confirmation, contact, and admin-invite emails to
actually send — see the Resend domain-verification note in
[Security notes](#security-notes-first-login) below.

`ADMIN_SEED_EMAIL`/`ADMIN_SEED_PASSWORD` set the credentials for the first
admin account, seeded on server startup (`AuthService.SeedAdmin`) — it only
acts when `admin_users` is completely empty, so it's a no-op on every
restart after the first. Set these to real values before first deploy;
there's no separate password-change step needed afterward.

### Storefront — `storefront/.env`

**Build-time, not runtime** — Astro inlines `PUBLIC_*` vars into the
JavaScript bundle when you run `npm run build`. Setting them in the
systemd unit's `Environment=` lines (already in
`aclsons-storefront.service`) only affects the running Node process, which
is too late for these. Set this before every build:

```bash
cd /opt/aclsons/storefront
cp .env.example .env
```

```
PUBLIC_API_URL=https://aclsons.com
PUBLIC_SITE_URL=https://aclsons.com
```

(Not `http://localhost:8080` for `PUBLIC_API_URL` — this is what the
*browser* uses for client-side fetches, e.g. product search/filter on the
products page, so it must be the public API URL Caddy proxies, not the
internal Go port.)

`PUBLIC_SITE_URL` feeds Astro's own `site` config (`astro.config.mjs`) —
used to build absolute URLs in `sitemap.xml` and `/llms.txt` (the latter
links out to `/api/catalog` for AI agents/crawlers). Leaving it unset
silently defaults to `http://localhost:4321`, so both of those end up
pointing at localhost in production — always set it explicitly.

### Admin panel — `admin/.env`

Also build-time (Vite, same rule as above):

```bash
cd /opt/aclsons/admin
cat > .env <<'EOF'
VITE_API_BASE_URL=https://aclsons.com/api/admin
EOF
```

## 4. Build everything

From `/opt/aclsons`:

```bash
sudo -u aclsons bash -c '
  cd /opt/aclsons
  make build          # -> bin/aclsons
  cp bin/aclsons aclsons-go   # systemd ExecStart expects this exact name/path
  cd storefront && npm ci && npm run build
  cd ../admin && npm ci && npm run build
'
```

- Go binary: `bin/aclsons` → copied to `/opt/aclsons/aclsons-go` (matches
  `ExecStart` in `deploy/aclsons.service`).
- Storefront: `storefront/dist/server/entry.mjs` is what
  `aclsons-storefront.service` runs directly with `node`.
- Admin: `admin/dist/` is served as static files straight from disk by
  Caddy — no process for it.

`npm ci` (not `npm install`) uses the committed lockfiles exactly — safer
for reproducible deploys.

## 5. Directory layout & permissions

The Go service runs under `ProtectSystem=strict` (see
`deploy/aclsons.service`) — everything under `/opt/aclsons` is read-only to
the process *except* the two paths explicitly listed in `ReadWritePaths`.
Pre-create them so the hardened sandbox doesn't fight the app on first
start:

```bash
sudo -u aclsons mkdir -p /opt/aclsons/data /opt/aclsons/uploads
```

(`uploads/{products,hero-images,videos/hero,avatars,categories}` and
`data/aclsons.db` are created automatically by the app on startup once
these two parent directories exist and are writable.)

Migrations live in `/opt/aclsons/migrations` — already there from the git
checkout — and apply automatically every time the Go binary starts (see
`database.Migrate` in `cmd/server/main.go`). No manual migration step,
ever, including on first deploy.

## 6. Install the systemd services

```bash
sudo cp deploy/aclsons.service deploy/aclsons-storefront.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now aclsons.service
sudo systemctl enable --now aclsons-storefront.service
sudo systemctl status aclsons.service aclsons-storefront.service
```

`aclsons-storefront.service` declares `Requires=aclsons.service`, so it
won't start (and systemd will stop it) if the API is down.

## 7. Caddy — reverse proxy + TLS

```bash
sudo cp deploy/Caddyfile /etc/caddy/Caddyfile
```

Edit the two site blocks if your domains aren't `aclsons.com` /
`admin.aclsons.com`. Then:

```bash
sudo mkdir -p /var/log/caddy
sudo systemctl reload caddy    # or: systemctl enable --now caddy, if not already running
```

Caddy gets a Let's Encrypt certificate automatically the first time it
serves each domain — no manual certbot step, but both DNS records (below)
need to already point at the VM first, or issuance will fail.

### DNS

Point both domains at the VM's public IP before reloading Caddy:

```
aclsons.com        A     <vm-ip>
admin.aclsons.com  A     <vm-ip>
```

### Firewall

Only `80` and `443` need to be open to the world. `8080` and `4321` are
bound to `localhost` by the systemd units / Caddy config — don't open them
externally.

## 8. First-run checklist

```bash
# API responding
curl -s https://aclsons.com/api/health   # or curl localhost:8080/health from the VM

# Storefront rendering
curl -sI https://aclsons.com/ | head -1

# Admin panel loading
curl -sI https://admin.aclsons.com/ | head -1

# Migrations actually ran
sudo journalctl -u aclsons.service -n 50 --no-pager | grep -i migrat
```

Then log into `https://admin.aclsons.com` — see
[Security notes](#security-notes-first-login) for the default credentials
and what to do immediately after.

## 9. Deploying updates

```bash
sudo -u aclsons bash -c '
  cd /opt/aclsons
  git pull
  make build && cp bin/aclsons aclsons-go
  cd storefront && npm ci && npm run build
  cd ../admin && npm ci && npm run build
'
sudo systemctl restart aclsons.service aclsons-storefront.service
```

New migrations (`migrations/NNNN_*.sql` added since the last deploy) apply
automatically on that restart — nothing extra to run. Admin panel changes
(new `admin/dist/`) go live on the next page load, no restart needed since
Caddy serves it directly from disk.

## 10. Backups

`deploy/backup.sh` does an online SQLite backup (safe to run while the DB is
in use), gzips it, and prunes anything older than 7 days.

```bash
sudo cp deploy/backup.sh /opt/aclsons/deploy/backup.sh   # already there from git, just confirming perms
sudo chmod +x /opt/aclsons/deploy/backup.sh
sudo -u aclsons crontab -e
```

Add:

```
0 */6 * * * /opt/aclsons/deploy/backup.sh >> /opt/aclsons/backups/backup.log 2>&1
```

Uploaded files (`/opt/aclsons/uploads`) aren't covered by this script —
back that directory up separately (it's just local disk, so any file-level
backup tool works).

## 11. Logs & troubleshooting

```bash
# Live tail
sudo journalctl -u aclsons.service -f
sudo journalctl -u aclsons-storefront.service -f

# Caddy access/error logs
sudo tail -f /var/log/caddy/aclsons.log
sudo tail -f /var/log/caddy/aclsons-admin.log

# Service won't start
sudo systemctl status aclsons.service
sudo journalctl -u aclsons.service -n 100 --no-pager
```

Common causes if the API won't start: `.env` missing/unreadable (check
ownership — must be readable by the `aclsons` user), or
`/opt/aclsons/data`/`/opt/aclsons/uploads` not writable by `aclsons`
(re-check step 5).

Common cause if the storefront loads but product search/images are broken:
`storefront/.env`'s `PUBLIC_API_URL` was wrong (or missing) *at build time*
— fix it and rebuild, a runtime env change won't help (see step 3).

## Security notes {#security-notes-first-login}

- **Set real `ADMIN_SEED_EMAIL`/`ADMIN_SEED_PASSWORD` values before first
  deploy.** These aren't baked into a migration file — they're only ever
  used once, to seed the first `super_admin` row when `admin_users` is
  empty. If you deploy with the `.env.example` defaults, log in once and
  change the password immediately (or invite a proper super-admin and
  deactivate the seed account).
- **`JWT_SECRET` must be a real random value in production** — sessions are
  forgeable with the dev default.
- **Resend requires domain verification** before `RESEND_API_KEY` will
  actually deliver mail — add and verify your sending domain at
  [resend.com/domains](https://resend.com/domains). Until then, invite/order/
  contact emails silently fail (logged server-side, not surfaced to the
  admin UI) — check `journalctl -u aclsons.service` if invites aren't
  arriving.
- Never commit `.env` (root, `storefront/.env`, or `admin/.env`) — all three
  are gitignored; keep it that way.
