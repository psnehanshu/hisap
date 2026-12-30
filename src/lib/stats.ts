import type { Book, Category, Expense } from '../types';
import { colors } from '../theme';
import { groupLabel } from './format';

export type Timeframe = 'week' | 'month' | 'year' | 'all' | 'custom';

export const TIMEFRAMES: { key: Timeframe; label: string }[] = [
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
  { key: 'year', label: 'Year' },
  { key: 'all', label: 'All time' },
  { key: 'custom', label: 'Custom' },
];

export function timeframeStart(tf: Timeframe): number {
  const now = new Date();
  switch (tf) {
    case 'week': {
      const d = new Date(now);
      d.setDate(d.getDate() - 6);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    }
    case 'month':
      return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    case 'year':
      return new Date(now.getFullYear(), 0, 1).getTime();
    default:
      return 0;
  }
}

export function filterExpenses(
  expenses: Expense[],
  opts: { bookId?: string | null; tf?: Timeframe } = {}
): Expense[] {
  const start = opts.tf ? timeframeStart(opts.tf) : 0;
  return expenses.filter((e) => {
    if (opts.bookId && e.bookId !== opts.bookId) return false;
    if (start && new Date(e.date).getTime() < start) return false;
    return true;
  });
}

export function total(expenses: Expense[]): number {
  return expenses.reduce((sum, e) => sum + e.amount, 0);
}

export type Slice = { key: string; label: string; color: string; amount: number; pct: number };

/** Fill in whole percentages that add up to 100, giving the spare points to the largest remainders. */
function withPercents(slices: Slice[]): Slice[] {
  const sum = slices.reduce((t, s) => t + s.amount, 0) || 1;
  const exact = slices.map((s) => (s.amount / sum) * 100);
  const pct = exact.map(Math.floor);
  const spare = Math.round(exact.reduce((t, x) => t + x, 0)) - pct.reduce((t, x) => t + x, 0);
  exact
    .map((x, i) => ({ i, rem: x - pct[i] }))
    .sort((a, b) => b.rem - a.rem)
    .slice(0, spare)
    .forEach(({ i }) => pct[i]++);
  return slices.map((s, i) => ({ ...s, pct: pct[i] }));
}

export function byCategory(expenses: Expense[], categories: Category[]): Slice[] {
  const map = new Map<string, number>();
  for (const e of expenses) map.set(e.categoryId, (map.get(e.categoryId) ?? 0) + e.amount);
  const slices = [...map.entries()]
    .map(([catId, amount]) => {
      const c = categories.find((x) => x.id === catId);
      return {
        key: catId,
        label: c?.label ?? 'Uncategorized',
        color: c?.color ?? '#999',
        amount,
        pct: 0,
      };
    })
    .sort((a, b) => b.amount - a.amount);
  return withPercents(slices);
}

export function byBook(expenses: Expense[], books: Book[]): Slice[] {
  const map = new Map<string, number>();
  for (const e of expenses) map.set(e.bookId, (map.get(e.bookId) ?? 0) + e.amount);
  const slices = [...map.entries()]
    .map(([bookId, amount]) => {
      const b = books.find((x) => x.id === bookId);
      return {
        key: bookId,
        label: b?.name ?? 'Unknown',
        color: b?.color ?? '#999',
        amount,
        pct: 0,
      };
    })
    .sort((a, b) => b.amount - a.amount);
  return withPercents(slices);
}

export type PieSlice = Slice & { textColor: string };

/** Hues that stay distinguishable from each other (incl. for colour-blind users) on the cream ground. */
const PIE_COLORS = [
  { color: '#b2622d', textColor: colors.bg },
  { color: '#439bf7', textColor: colors.text },
  { color: '#823953', textColor: colors.bg },
  { color: '#72ac36', textColor: colors.text },
  { color: '#20709f', textColor: colors.bg },
  { color: '#9065d0', textColor: colors.bg },
];
const PIE_OTHER = { color: '#b3aa9b', textColor: colors.text };

/**
 * Colour category slices for a pie. The six biggest get a hue each and the rest
 * share grey. `ranking` is the category order across every book: it decides
 * which hue a category prefers, so changing the book selection rarely recolours it.
 */
export function colorForPie(slices: Slice[], ranking: string[]): PieSlice[] {
  const taken = new Set<number>();
  return slices.map((s, i) => {
    if (i >= PIE_COLORS.length) return { ...s, ...PIE_OTHER };
    let slot = Math.max(0, ranking.indexOf(s.key)) % PIE_COLORS.length;
    while (taken.has(slot)) slot = (slot + 1) % PIE_COLORS.length;
    taken.add(slot);
    return { ...s, ...PIE_COLORS[slot] };
  });
}

/** The slices to draw: everything past the coloured ones is merged into "Other". */
export function mergeOther(slices: PieSlice[]): PieSlice[] {
  const rest = slices.slice(PIE_COLORS.length);
  if (rest.length < 2) return slices;
  return [
    ...slices.slice(0, PIE_COLORS.length),
    {
      key: OTHER_KEY,
      label: 'Other',
      amount: rest.reduce((sum, s) => sum + s.amount, 0),
      pct: rest.reduce((sum, s) => sum + s.pct, 0),
      ...PIE_OTHER,
    },
  ];
}

export const OTHER_KEY = '__other__';

export type Day = { key: string; date: Date; amount: number; count: number };

export const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/**
 * Daily totals in 7-day pages, newest page first (days within a page run
 * oldest to newest). Pages count back from today, as far as the first expense.
 */
export function byWeek(expenses: Expense[]): Day[][] {
  if (expenses.length === 0) return [];
  const sums = new Map<string, { amount: number; count: number }>();
  let first = Infinity;
  let last = Date.now();
  for (const e of expenses) {
    const d = new Date(e.date);
    first = Math.min(first, d.getTime());
    last = Math.max(last, d.getTime());
    const cur = sums.get(dayKey(d)) ?? { amount: 0, count: 0 };
    sums.set(dayKey(d), { amount: cur.amount + e.amount, count: cur.count + 1 });
  }
  const end = new Date(last);
  const start = new Date(first);
  start.setHours(0, 0, 0, 0);
  // Step by calendar date, not by 24h, so clock changes can't skip or repeat a day.
  const dayAt = (back: number) => new Date(end.getFullYear(), end.getMonth(), end.getDate() - back);

  const weeks: Day[][] = [];
  for (let w = 0; dayAt(w * 7) >= start; w++) {
    weeks.push(
      [6, 5, 4, 3, 2, 1, 0].map((i) => {
        const date = dayAt(w * 7 + i);
        const key = dayKey(date);
        return { key, date, ...(sums.get(key) ?? { amount: 0, count: 0 }) };
      })
    );
  }
  return weeks;
}

export type ExpenseGroup = { label: string; items: Expense[] };

/** Group expenses by day label (Today / Yesterday / date), newest first. */
export function groupByDay(expenses: Expense[]): ExpenseGroup[] {
  const sorted = [...expenses].sort((a, b) => +new Date(b.date) - +new Date(a.date));
  const groups: ExpenseGroup[] = [];
  for (const e of sorted) {
    const label = groupLabel(e.date);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(e);
    else groups.push({ label, items: [e] });
  }
  return groups;
}

export function monthLabel(): string {
  return new Date().toLocaleDateString('en-US', { month: 'long' });
}
