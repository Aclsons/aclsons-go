# Storefront

The shop customers see: Astro, rendered on the server for each request, with React for the parts that move (cart,
carousels, checkout). It needs the API running; see the [main README](../README.md).

```bash
npm ci
npm run dev      # http://localhost:4321
npm run build    # then: npm run start
```

`PUBLIC_API_URL` in `.env` says where the API is.
