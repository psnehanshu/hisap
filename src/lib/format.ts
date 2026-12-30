import { currencySymbol } from '../types';

export function formatAmount(amount: number, currency = 'USD', withSymbol = true): string {
  const fixed = Math.abs(amount) >= 1000 || amount % 1 !== 0 ? 2 : 2;
  const n = amount.toLocaleString('en-US', {
    minimumFractionDigits: fixed,
    maximumFractionDigits: fixed,
  });
  return withSymbol ? `${currencySymbol(currency)}${n}` : n;
}

/** Short form for tight spots like chart labels: "$845", "$1.2k", "$3.4M". */
export function formatCompact(amount: number, currency = 'USD'): string {
  const abs = Math.abs(amount);
  // Thresholds sit just below the unit so 999.6 reads "1k", not "1000".
  const [div, unit] = abs >= 999_500 ? [1e6, 'M'] : abs >= 999.5 ? [1e3, 'k'] : [1, ''];
  const n = amount / div;
  const digits = unit && Math.abs(n) < 99.95 ? 1 : 0;
  // Keep tiny amounts from reading as zero.
  const text = !unit && abs > 0 && abs < 1 ? n.toFixed(2) : n.toFixed(digits).replace(/\.0$/, '');
  return `${currencySymbol(currency)}${text}${unit}`;
}

/** "Today", "Yesterday", or "Jul 2" / "Mar 3, 2025". */
export function groupLabel(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((startOf(now) - startOf(d)) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  const sameYear = d.getFullYear() === now.getFullYear();
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

/** "Today, Jul 17" for the date-field chip. */
export function dateChipLabel(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((startOf(now) - startOf(d)) / 86400000);
  const md = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (diffDays === 0) return `Today, ${md}`;
  if (diffDays === 1) return `Yesterday, ${md}`;
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}
