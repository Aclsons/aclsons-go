// Deterministic "identicon" color for a customer avatar — the same email
// always maps to the same color. Mirrors admin/src/lib/avatar-color.ts
// (duplicated rather than shared, matching this project's existing
// convention of small per-frontend utility copies).
const PALETTE = [
  '#dc2626', // red
  '#ea580c', // orange
  '#d97706', // amber
  '#65a30d', // lime
  '#16a34a', // green
  '#059669', // emerald
  '#0d9488', // teal
  '#0891b2', // cyan
  '#2563eb', // blue
  '#4f46e5', // indigo
  '#7c3aed', // violet
  '#9333ea', // purple
  '#c026d3', // fuchsia
  '#db2777', // pink
  '#e11d48', // rose
];

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function colorForEmail(email: string): string {
  return PALETTE[hashString(email.trim().toLowerCase()) % PALETTE.length];
}

export function initialFor(name: string | null | undefined, email: string): string {
  const source = name?.trim() || email.trim();
  return source ? source.charAt(0).toUpperCase() : '?';
}
