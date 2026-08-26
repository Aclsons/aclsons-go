export function paiseToRupeesString(paise: number): string {
  return (paise / 100).toFixed(2)
}

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100)
}

export function formatRupees(paise: number): string {
  return `₹${paiseToRupeesString(paise)}`
}

export function formatDate(iso: string): string {
  const d = new Date(iso.replace(' ', 'T'))
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
