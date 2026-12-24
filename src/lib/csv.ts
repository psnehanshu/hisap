import type { Book, Category, Expense } from '../types';

function csvCell(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** All expenses as CSV, oldest first. The BOM makes Excel read it as UTF-8. */
export function buildExpensesCsv(
  expenses: Expense[],
  books: Book[],
  categories: Category[]
): string {
  const bookName = (id: string) => books.find((b) => b.id === id)?.name ?? '';
  const catName = (id: string) => categories.find((c) => c.id === id)?.label ?? '';
  const rows = [['Date', 'Book', 'Category', 'Description', 'Amount', 'Currency']];
  for (const e of [...expenses].sort((a, b) => +new Date(a.date) - +new Date(b.date))) {
    rows.push([
      new Date(e.date).toISOString(),
      bookName(e.bookId),
      catName(e.categoryId),
      e.description,
      e.amount.toFixed(2),
      e.currency,
    ]);
  }
  return '\ufeff' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
}

export function csvFileName(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `hisap-expenses-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.csv`;
}
