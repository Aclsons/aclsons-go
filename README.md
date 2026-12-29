# ACL Sons

The online shop for ACL Sons, a family grain and spice business in Kerala, trading since 1935. Customers order for
pickup or local delivery. The shop's staff manage products, orders and page content themselves.

[Shop](https://dev.aclsons.com) | [Admin panel](https://dev.admin.aclsons.com) (staff login needed)

## How it fits together

```mermaid
flowchart LR
    C[Customer] --> S[Storefront<br/>Astro]
    T[Staff] --> A[Admin panel<br/>React]
    S --> G[API<br/>Go]
    A --> G
    G --> D[(SQLite)]
    G --> U[Uploaded photos]
    G --> N[Email and WhatsApp]
```

| Folder | What's in it |
|---|---|
| `cmd/server`, `internal/` | The API. Business rules live in `internal/services` and know nothing about HTTP. |
| `storefront/` | The shop customers see, rendered on the server for each request |
| `admin/` | The staff panel, which also installs on a phone |
| `migrations/` | Database changes, applied in order when the API starts |
| `bruno/` | Every API route as a [Bruno](https://www.usebruno.com) request |
| `deploy/`, `docs/deploy.md` | Services, web server, backups, and how to set up a server |

## Choices worth knowing

- **The server sets the price.** The browser sends product ids and quantities. Prices are read from the database in the
  same transaction that saves the order, and copied into it, so later price changes don't touch old orders.
- **Money is whole paise**, in the database and in the API. Only the two frontends turn it into rupees.
- **Edits show on the next page load.** The API runs next to the storefront, so there is nothing to rebuild.
- **Every staff edit is recorded**, with who made it and the old and new values.
- **A role is a ceiling.** Permissions can take access away from a person, never give more than their role allows.
- **SQLite on one server** is enough for a shop this size, and a backup is one file.

`PLAN.md` has the longer reasoning.

## Run it

You need Go 1.25 and Node 22.12 or newer.

```bash
cp .env.example .env     # then set JWT_SECRET, ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD
(cd storefront && npm ci && cp .env.example .env)
(cd admin && npm ci)
```

Then, each in its own terminal:

```bash
make dev          # API         http://localhost:8080
make storefront   # shop        http://localhost:4321
make admin        # admin panel http://localhost:5173
```

The first start creates one admin from the `ADMIN_SEED_*` values. Set your own before that first start: changing them
later doesn't change an account that already exists.

Email and WhatsApp messages need their own keys. Everything else works without them.

## Tests

```bash
make test
```

They run against a real database built from the migrations, and cover the parts where a mistake would hurt: order
totals, refused orders, one customer reading another's order, sign-up codes, staff permissions and the edit history.
The frontends have no automated tests yet.

## Limits today

- Payment is cash on delivery only.
- One order can hold up to 100 of each product.
- Delivery covers pincodes 682030 to 682033, for a fixed fee of ₹50.
- The cart matches products by name, so two products with the same name would be counted as one.
