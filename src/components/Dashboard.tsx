import { ArrowRight, Lightbulb, Pencil, Plus, TrendingDown, TrendingUp } from 'lucide-react';
import type { Category, CurrencyCode, ThemeMode, Transaction } from '../types';
import type {
  CategoryBreakdownItem,
  DailySpendItem,
  MonthlyBarItem,
  MonthlySummary,
} from '../utils/analytics';
import { formatCurrency, formatMonthLabel, formatShortDate } from '../utils/format';
import { Charts } from './Charts';

interface DashboardProps {
  selectedMonth: string;
  summary: MonthlySummary;
  categoryBreakdown: CategoryBreakdownItem[];
  last6Months: MonthlyBarItem[];
  dailySpending: DailySpendItem[];
  recentTransactions: Transaction[];
  categories: Category[];
  insight: string;
  currency: CurrencyCode;
  theme: ThemeMode;
  onAddTransaction: (type?: 'expense' | 'income') => void;
  onEditTransaction: (tx: Transaction) => void;
  onViewAllTransactions: () => void;
}

export function Dashboard({
  selectedMonth,
  summary,
  categoryBreakdown,
  last6Months,
  dailySpending,
  recentTransactions,
  categories,
  insight,
  currency,
  theme,
  onAddTransaction,
  onEditTransaction,
  onViewAllTransactions,
}: DashboardProps) {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const isPositiveBalance = summary.balance >= 0;

  return (
    <div className="space-y-6">
      {/* Page Intro + Auto-generated Insight */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Financial overview
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Summary and spending patterns for {formatMonthLabel(selectedMonth)}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onAddTransaction('income')}
            className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            Add income
          </button>
          <button
            type="button"
            onClick={() => onAddTransaction('expense')}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add expense
          </button>
        </div>
      </div>

      {/* Auto-generated Spending Insight */}
      <div
        role="region"
        aria-label="Spending insight"
        className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-400">
          <Lightbulb className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Monthly insight</p>
          <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100">{insight}</p>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <section aria-label="Monthly summary metrics" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total spent
          </p>
          <p className="mt-1.5 font-mono text-lg font-semibold tracking-tight text-slate-900 tabular-nums sm:mt-2 sm:text-2xl dark:text-slate-100">
            {formatCurrency(summary.totalSpent, currency)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 sm:mt-2 dark:text-slate-400">
            {summary.expenseCount} {summary.expenseCount === 1 ? 'expense' : 'expenses'} in{' '}
            {formatMonthLabel(selectedMonth, true)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total income
          </p>
          <p className="mt-1.5 font-mono text-lg font-semibold tracking-tight text-emerald-700 tabular-nums sm:mt-2 sm:text-2xl dark:text-emerald-400">
            {formatCurrency(summary.totalIncome, currency)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 sm:mt-2 dark:text-slate-400">
            {summary.incomeCount} {summary.incomeCount === 1 ? 'entry' : 'entries'} recorded
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-1.5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Balance
            </p>
            <span
              className={`inline-flex items-center gap-0.5 text-[11px] font-medium sm:gap-1 sm:text-xs ${
                isPositiveBalance
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {isPositiveBalance ? (
                <TrendingUp className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              ) : (
                <TrendingDown className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              )}
              {isPositiveBalance ? 'Surplus' : 'Deficit'}
            </span>
          </div>
          <p
            className={`mt-1.5 font-mono text-lg font-semibold tracking-tight tabular-nums sm:mt-2 sm:text-2xl ${
              isPositiveBalance
                ? 'text-slate-900 dark:text-slate-100'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {formatCurrency(summary.balance, currency)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 sm:mt-2 dark:text-slate-400">
            Income minus expenses
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Average daily spend
          </p>
          <p className="mt-1.5 font-mono text-lg font-semibold tracking-tight text-slate-900 tabular-nums sm:mt-2 sm:text-2xl dark:text-slate-100">
            {formatCurrency(summary.averageDailySpend, currency)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 sm:mt-2 dark:text-slate-400">
            Across {summary.daysCounted} {summary.daysCounted === 1 ? 'day' : 'days'}
          </p>
        </div>
      </section>

      {/* Interactive Recharts Visualizations */}
      <Charts
        categoryBreakdown={categoryBreakdown}
        last6Months={last6Months}
        dailySpending={dailySpending}
        currency={currency}
        theme={theme}
        selectedMonth={selectedMonth}
      />

      {/* Recent Transactions (Last 5) */}
      <section
        aria-label="Recent transactions"
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Recent transactions
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Latest 5 entries for {formatMonthLabel(selectedMonth)}
            </p>
          </div>
          <button
            type="button"
            onClick={onViewAllTransactions}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-teal-700 transition-colors hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:text-teal-400 dark:hover:bg-teal-950/60 whitespace-nowrap"
          >
            View all
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center dark:border-slate-800">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No transactions in {formatMonthLabel(selectedMonth)}
            </p>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              Log an expense or income entry to start tracking your cash flow for this month.
            </p>
            <button
              type="button"
              onClick={() => onAddTransaction('expense')}
              className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add first expense
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {recentTransactions.map((tx) => {
              const cat = catMap.get(tx.categoryId);
              const catName = cat?.name ?? 'Other';
              const catColor = cat?.color ?? '#64748B';
              const displayTitle = tx.note || catName;
              const isIncome = tx.type === 'income';

              return (
                <li
                  key={tx.id}
                  className="flex items-center justify-between gap-4 py-3.5 first:pt-1 last:pb-1"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span
                      className="h-3 w-3 shrink-0 rounded-[3px]"
                      style={{ backgroundColor: catColor }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {displayTitle}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span>{catName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{tx.paymentMethod}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatShortDate(tx.date)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`font-mono text-sm font-semibold tabular-nums ${
                        isIncome
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {isIncome
                        ? formatCurrency(tx.amount, currency, { showSign: true })
                        : `−${formatCurrency(tx.amount, currency)}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditTransaction(tx)}
                      aria-label={`Edit "${displayTitle}"`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
