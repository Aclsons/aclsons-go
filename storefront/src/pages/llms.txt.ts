import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => {
  const siteUrl = site?.toString().replace(/\/$/, '') ?? 'http://localhost:4321';

  const body = `# ACL Sons (AC Lonappan Sons)
> Premium grains, pulses, spices and kitchen essentials since 1935.

## About
ACL Sons is a local grocery and spice shop in Nandikara, Thrissur, Kerala, India, established in 1935. We offer home delivery to Kochi (pincodes 682030-682033) and shop pickup.

## Website
- Store: ${siteUrl}/
- Products: ${siteUrl}/products
- About: ${siteUrl}/about
- Contact: ${siteUrl}/contact

## Contact
- Phone: +91 9846042075
- Email: aclsons@yahoo.co.in
- Address: Nandikara, Thrissur, Kerala, India - 680301

## Products
Categories: Rice, Spices, Flours & Powders, Legumes & Pulses, Dry Fruits & Nuts, Kitchen Staples, Snacks & Sweets

## Product Data API
- Full catalog (JSON): ${siteUrl}/api/catalog
- Returns every product currently for sale — title, description, packet size, price (in paise; divide by 100 for rupees), category, and image URLs. No pagination, no authentication required.
- Rate limit: 1 request per 3 seconds per client. Fetch once and cache — repeated calls faster than that return HTTP 429.

## Ordering
- Payment: Cash on delivery only
- Delivery fee: Rs.50 (Kochi area)
- Pickup: Free from shop
`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
