import type { Category, PaymentMethod, Transaction, TransactionType } from '../types';
import { sortTransactionsNewestFirst } from './analytics';

const CSV_HEADERS = ['Date', 'Type', 'Amount', 'Category', 'Payment Method', 'Note'];
const VALID_METHODS: PaymentMethod[] = ['Cash', 'Card', 'UPI', 'Other'];

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportTransactionsToCsv(
  transactions: Transaction[],
  categories: Category[]
): string {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const ordered = sortTransactionsNewestFirst(transactions);
  const rows = [CSV_HEADERS.join(',')];

  for (const tx of ordered) {
    const categoryName = catMap.get(tx.categoryId) ?? 'Other';
    const cells = [
      tx.date,
      tx.type,
      String(tx.amount),
      categoryName,
      tx.paymentMethod,
      tx.note,
    ].map(escapeCsvCell);
    rows.push(cells.join(','));
  }

  return rows.join('\n');
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export interface CsvImportResult {
  transactions: Transaction[];
  skipped: number;
  errors: string[];
}

export function parseTransactionsFromCsv(
  csvText: string,
  categories: Category[]
): CsvImportResult {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((line) => line.trim().length > 0);

  if (lines.length < 2) {
    return {
      transactions: [],
      skipped: 0,
      errors: ['CSV file must contain a header row and at least one transaction row.'],
    };
  }

  const headerCells = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idxDate = headerCells.findIndex((h) => h.includes('date'));
  const idxType = headerCells.findIndex((h) => h.includes('type'));
  const idxAmount = headerCells.findIndex((h) => h.includes('amount'));
  const idxCategory = headerCells.findIndex((h) => h.includes('category'));
  const idxMethod = headerCells.findIndex((h) => h.includes('payment') || h.includes('method'));
  const idxNote = headerCells.findIndex((h) => h.includes('note') || h.includes('desc'));

  if (idxDate === -1 || idxAmount === -1) {
    return {
      transactions: [],
      skipped: 0,
      errors: ['CSV header must include at least "Date" and "Amount" columns.'],
    };
  }

  const transactions: Transaction[] = [];
  const errors: string[] = [];
  let skipped = 0;

  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i]);
    const date = cells[idxDate] ?? '';
    const amountRaw = (cells[idxAmount] ?? '').replace(/[^0-9.-]/g, '');
    const amount = Number(amountRaw);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      skipped += 1;
      errors.push(`Row ${i + 1}: Invalid date "${date}" (expected YYYY-MM-DD).`);
      continue;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      skipped += 1;
      errors.push(`Row ${i + 1}: Invalid amount "${cells[idxAmount] ?? ''}".`);
      continue;
    }

    const rawType = idxType !== -1 ? (cells[idxType] ?? '').toLowerCase() : 'expense';
    const type: TransactionType = rawType === 'income' ? 'income' : 'expense';

    const rawCategory = idxCategory !== -1 ? (cells[idxCategory] ?? '').toLowerCase() : '';
    const matchedCat =
      categories.find((c) => c.type === type && c.name.toLowerCase() === rawCategory) ??
      categories.find((c) => c.name.toLowerCase() === rawCategory) ??
      categories.find((c) => c.type === type && c.name.toLowerCase().includes('other')) ??
      categories.find((c) => c.type === type) ??
      categories[0];

    const rawMethod = idxMethod !== -1 ? (cells[idxMethod] ?? '') : 'Other';
    const paymentMethod =
      VALID_METHODS.find((m) => m.toLowerCase() === rawMethod.toLowerCase()) ?? 'Other';

    const note = idxNote !== -1 ? cells[idxNote] ?? '' : '';

    transactions.push({
      id: `imp_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 7)}`,
      type,
      amount: Math.round(amount * 100) / 100,
      categoryId: matchedCat?.id ?? 'cat_other',
      date,
      note,
      paymentMethod,
      createdAt: new Date(Date.now() - i * 1000).toISOString(),
    });
  }

  return { transactions, skipped, errors };
}
