# Admin panel

Where the staff manage products, orders, customers and page content: React, built with Vite, and installable on a phone.
It needs the API running; see the [main README](../README.md). Code conventions are in [CLAUDE.md](CLAUDE.md).

```bash
npm ci
npm run dev      # http://localhost:5173
npm run build    # static files in dist/
npm run lint
```

`VITE_API_BASE_URL` in `.env` says where the API is.
