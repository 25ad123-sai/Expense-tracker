import type { Category, Transaction, TransactionFilters } from '../types';
import {
  formatMonthLabel,
  getDaysInMonth,
  getLastNMonths,
  getMonthKey,
  getPreviousMonthKey,
  pad2,
} from './format';

export interface MonthlySummary {
  totalSpent: number;
  totalIncome: number;
  balance: number;
  averageDailySpend: number;
  daysCounted: number;
  expenseCount: number;
  incomeCount: number;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  color: string;
  amount: number;
  percentage: number;
  count: number;
}

export interface MonthlyBarItem {
  monthKey: string;
  label: string;
  spent: number;
  income: number;
}

export interface DailySpendItem {
  day: number;
  date: string;
  label: string;
  amount: number;
}

export type BudgetStatus = 'normal' | 'warning' | 'exceeded';

export interface BudgetProgress {
  spent: number;
  limit: number;
  percent: number;
  rawPercent: number;
  remaining: number;
  status: BudgetStatus;
}

export function sortTransactionsNewestFirst(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    if (a.date !== b.date) {
      return b.date.localeCompare(a.date);
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function filterTransactions(
  transactions: Transaction[],
  filters: TransactionFilters
): Transaction[] {
  const q = filters.search.trim().toLowerCase();
  const useCustomRange = Boolean(filters.startDate || filters.endDate);

  const filtered = transactions.filter((tx) => {
    if (filters.type !== 'all' && tx.type !== filters.type) {
      return false;
    }
    if (filters.categoryId !== 'all' && tx.categoryId !== filters.categoryId) {
      return false;
    }
    if (filters.paymentMethod !== 'all' && tx.paymentMethod !== filters.paymentMethod) {
      return false;
    }
    if (useCustomRange) {
      if (filters.startDate && tx.date < filters.startDate) return false;
      if (filters.endDate && tx.date > filters.endDate) return false;
    } else if (filters.monthKey && getMonthKey(tx.date) !== filters.monthKey) {
      return false;
    }
    if (q && !tx.note.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  return sortTransactionsNewestFirst(filtered);
}

export function calculateMonthlySummary(
  transactions: Transaction[],
  monthKey: string,
  todayIso: string
): MonthlySummary {
  let totalSpent = 0;
  let totalIncome = 0;
  let expenseCount = 0;
  let incomeCount = 0;

  for (const tx of transactions) {
    if (getMonthKey(tx.date) !== monthKey) continue;
    if (tx.type === 'expense') {
      totalSpent += tx.amount;
      expenseCount += 1;
    } else {
      totalIncome += tx.amount;
      incomeCount += 1;
    }
  }

  const totalDays = getDaysInMonth(monthKey);
  const currentMonthKey = getMonthKey(todayIso);
  let daysCounted = totalDays;
  if (monthKey === currentMonthKey) {
    const dayOfMonth = Number(todayIso.slice(8, 10)) || 1;
    daysCounted = Math.max(1, Math.min(totalDays, dayOfMonth));
  } else if (monthKey > currentMonthKey) {
    daysCounted = 1;
  }

  const balance = totalIncome - totalSpent;
  const averageDailySpend = totalSpent > 0 ? totalSpent / daysCounted : 0;

  return {
    totalSpent: Math.round(totalSpent * 100) / 100,
    totalIncome: Math.round(totalIncome * 100) / 100,
    balance: Math.round(balance * 100) / 100,
    averageDailySpend: Math.round(averageDailySpend * 100) / 100,
    daysCounted,
    expenseCount,
    incomeCount,
  };
}

export function calculateCategoryBreakdown(
  transactions: Transaction[],
  categories: Category[],
  monthKey: string
): CategoryBreakdownItem[] {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const totals = new Map<string, { amount: number; count: number }>();
  let grandTotal = 0;

  for (const tx of transactions) {
    if (tx.type !== 'expense' || getMonthKey(tx.date) !== monthKey) continue;
    grandTotal += tx.amount;
    const prev = totals.get(tx.categoryId) ?? { amount: 0, count: 0 };
    totals.set(tx.categoryId, { amount: prev.amount + tx.amount, count: prev.count + 1 });
  }

  const items: CategoryBreakdownItem[] = [];
  for (const [categoryId, stats] of totals.entries()) {
    const cat = catMap.get(categoryId);
    items.push({
      categoryId,
      name: cat?.name ?? 'Other',
      color: cat?.color ?? '#64748B',
      amount: Math.round(stats.amount * 100) / 100,
      percentage: grandTotal > 0 ? Math.round((stats.amount / grandTotal) * 1000) / 10 : 0,
      count: stats.count,
    });
  }

  return items.sort((a, b) => b.amount - a.amount);
}

export function calculateLast6MonthsSpending(
  transactions: Transaction[],
  anchorMonthKey: string
): MonthlyBarItem[] {
  const months = getLastNMonths(anchorMonthKey, 6);
  const buckets = new Map<string, { spent: number; income: number }>();
  for (const m of months) {
    buckets.set(m, { spent: 0, income: 0 });
  }

  for (const tx of transactions) {
    const m = getMonthKey(tx.date);
    const bucket = buckets.get(m);
    if (!bucket) continue;
    if (tx.type === 'expense') {
      bucket.spent += tx.amount;
    } else {
      bucket.income += tx.amount;
    }
  }

  return months.map((m) => {
    const b = buckets.get(m) ?? { spent: 0, income: 0 };
    return {
      monthKey: m,
      label: formatMonthLabel(m, true),
      spent: Math.round(b.spent * 100) / 100,
      income: Math.round(b.income * 100) / 100,
    };
  });
}

export function calculateDailySpending(
  transactions: Transaction[],
  monthKey: string
): DailySpendItem[] {
  const totalDays = getDaysInMonth(monthKey);
  const byDay = new Array<number>(totalDays + 1).fill(0);

  for (const tx of transactions) {
    if (tx.type !== 'expense' || getMonthKey(tx.date) !== monthKey) continue;
    const day = Number(tx.date.slice(8, 10));
    if (day >= 1 && day <= totalDays) {
      byDay[day] += tx.amount;
    }
  }

  const items: DailySpendItem[] = [];
  for (let day = 1; day <= totalDays; day++) {
    items.push({
      day,
      date: `${monthKey}-${pad2(day)}`,
      label: String(day),
      amount: Math.round(byDay[day] * 100) / 100,
    });
  }
  return items;
}

export function calculateBudgetProgress(spent: number, limit: number): BudgetProgress {
  if (limit <= 0) {
    return {
      spent: Math.round(spent * 100) / 100,
      limit: 0,
      percent: 0,
      rawPercent: 0,
      remaining: 0,
      status: 'normal',
    };
  }
  const rawPercent = (spent / limit) * 100;
  const roundedPercent = Math.round(rawPercent);
  let status: BudgetStatus = 'normal';
  if (rawPercent >= 100) {
    status = 'exceeded';
  } else if (rawPercent >= 80) {
    status = 'warning';
  }
  return {
    spent: Math.round(spent * 100) / 100,
    limit: Math.round(limit * 100) / 100,
    percent: Math.min(100, roundedPercent),
    rawPercent: roundedPercent,
    remaining: Math.round((limit - spent) * 100) / 100,
    status,
  };
}

export function generateSpendingInsight(
  transactions: Transaction[],
  categories: Category[],
  monthKey: string
): string {
  const currentBreakdown = calculateCategoryBreakdown(transactions, categories, monthKey);
  if (currentBreakdown.length === 0) {
    return `No expenses logged for ${formatMonthLabel(monthKey)} yet. Add your first expense to unlock spending insights.`;
  }

  const prevMonthKey = getPreviousMonthKey(monthKey);
  const prevBreakdown = calculateCategoryBreakdown(transactions, categories, prevMonthKey);
  const prevByCat = new Map(prevBreakdown.map((item) => [item.categoryId, item.amount]));

  // Look for the most notable category change among significant categories
  let bestCandidate: { name: string; pctChange: number; deltaAbs: number } | null = null;
  for (const item of currentBreakdown) {
    const prevAmount = prevByCat.get(item.categoryId) ?? 0;
    if (prevAmount <= 0) continue;
    const pctChange = Math.round(((item.amount - prevAmount) / prevAmount) * 100);
    if (Math.abs(pctChange) < 5) continue;
    const deltaAbs = Math.abs(item.amount - prevAmount);
    if (!bestCandidate || deltaAbs > bestCandidate.deltaAbs) {
      bestCandidate = { name: item.name, pctChange, deltaAbs };
    }
  }

  if (bestCandidate) {
    const direction = bestCandidate.pctChange > 0 ? 'more' : 'less';
    return `You spent ${Math.abs(bestCandidate.pctChange)}% ${direction} on ${bestCandidate.name} than last month.`;
  }

  // Fallback: compare total spending month-over-month
  const currentTotal = currentBreakdown.reduce((sum, item) => sum + item.amount, 0);
  const prevTotal = prevBreakdown.reduce((sum, item) => sum + item.amount, 0);
  if (prevTotal > 0) {
    const totalPct = Math.round(((currentTotal - prevTotal) / prevTotal) * 100);
    if (totalPct === 0) {
      return `Your total spending in ${formatMonthLabel(monthKey)} is right in line with last month.`;
    }
    const direction = totalPct > 0 ? 'more' : 'less';
    return `Your overall spending is ${Math.abs(totalPct)}% ${direction} than last month.`;
  }

  // Fallback when there is no previous month data
  const top = currentBreakdown[0];
  return `${top.name} makes up ${Math.round(top.percentage)}% of your spending in ${formatMonthLabel(monthKey)}.`;
}

export function getAvailableMonths(transactions: Transaction[], todayIso: string): string[] {
  const currentMonth = getMonthKey(todayIso);
  const set = new Set<string>(getLastNMonths(currentMonth, 6));
  for (const tx of transactions) {
    set.add(getMonthKey(tx.date));
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}
