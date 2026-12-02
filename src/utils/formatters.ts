export function formatInr(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatInrCompact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 10000000) {
    return `₹${(value / 10000000).toFixed(2)} Cr`;
  }
  if (abs >= 100000) {
    return `₹${(value / 100000).toFixed(2)} L`;
  }
  return formatInr(value);
}

export function formatQty(value: number, uom?: string): string {
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(value);
  return uom ? `${formatted} ${uom}` : formatted;
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
