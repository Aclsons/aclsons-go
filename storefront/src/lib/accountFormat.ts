// Shared formatting helpers for the customer account "passbook" pages.

// The Go API's timestamps come from SQLite's datetime('now'), which is UTC
// formatted as "YYYY-MM-DD HH:MM:SS" (no timezone marker) — not valid ISO
// 8601, so some browsers fail to parse it directly via `new Date(...)`.
export function parseServerDate(value: string): Date {
  return new Date(value.replace(' ', 'T') + 'Z');
}

export function formatMemberSince(value: string | null | undefined): string {
  if (!value) return '—';
  return parseServerDate(value)
    .toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    .toUpperCase();
}

export function formatLedgerDate(value: string): string {
  return parseServerDate(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function memberNumber(id: number): string {
  return `AC-${String(id).padStart(6, '0')}`;
}

export function rupees(paise: number): string {
  return `₹${(paise / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
