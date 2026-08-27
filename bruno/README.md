# ACL Sons API — Bruno collection

Complete, working documentation for every route the Go API serves — open
this folder in [Bruno](https://www.usebruno.com/) (File → Open Collection).
Every one of the 61 routes registered in `cmd/server/main.go` has its own
request here, with a filled-in example body and a `docs` block covering
required role, exact field semantics, and real response/error shapes —
cross-checked against the actual handler/service code and, in several
places, against live responses from a running server, not just inferred
from reading Go source.

## Structure

- **Public/** — `/api/...`, no auth (storefront-facing)
- **Admin/** — `/api/admin/...`, session + CSRF required
  - **Auth/**, **Dashboard/**, **Products/**, **Categories/**, **Orders/**,
    **CMS/** (Hero Slides, FAQ, Testimonials), **Contact Submissions/**,
    **Uploads/**, **Users/**
- **System/** — health check + the static `/uploads/*` file server (not a
  JSON endpoint, documented for completeness)

## Running it

1. Pick the **Local** environment (top-right in Bruno) — points at
   `http://localhost:8080` with the dev seed admin credentials already
   filled in (`admin@aclsons.com` / `changeme`). A **Production** stub
   exists too, with empty credentials — fill those in yourself, never commit
   real ones.
2. Run **Admin/Auth/Login**.
3. Run **Admin/Auth/Get Current User (Me)** — this is what actually sets the
   CSRF cookie (see the `Admin` folder's own docs for why). A collection
   script auto-captures it into `{{csrfToken}}` from here on.
4. Everything else under `Admin/` now works, including every mutation.

Public routes and System/Health Check need none of the above — they work
standalone.

## Keeping this in sync

If you add, remove, or change a route in `cmd/server/main.go`, update the
matching `.bru` file here in the same change. The source of truth for exact
request/response shapes is always `internal/handlers/api/**` and
`internal/handlers/api/dto/dto.go` — if this collection and the Go code ever
disagree, the Go code is right and this needs fixing, not the other way
around.
