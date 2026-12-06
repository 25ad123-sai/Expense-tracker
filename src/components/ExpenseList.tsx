import { useMemo, useState } from 'react';
import { Pencil, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import type {
  Category,
  CurrencyCode,
  PaymentMethod,
  Transaction,
  TransactionType,
} from '../types';
import { filterTransactions } from '../utils/analytics';
import { formatCurrency, formatMonthLabel, formatShortDate } from '../utils/format';
import { ConfirmDialog } from './ConfirmDialog';

interface ExpenseListProps {
  transactions: Transaction[];
  categories: Category[];
  selectedMonth: string;
  currency: CurrencyCode;
  onAddTransaction: (type?: TransactionType) => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (tx: Transaction) => void;
}

const PAYMENT_METHODS: Array<PaymentMethod | 'all'> = ['all', 'UPI', 'Card', 'Cash', 'Other'];

export function ExpenseList({
  transactions,
  categories,
  selectedMonth,
  currency,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
}: ExpenseListProps) {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<TransactionType | 'all'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [scopeAllMonths, setScopeAllMonths] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null);

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const filtered = useMemo(
    () =>
      filterTransactions(transactions, {
        monthKey: scopeAllMonths ? undefined : selectedMonth,
        search,
        categoryId,
        paymentMethod,
        type: typeFilter,
        startDate,
        endDate,
      }),
    [transactions, scopeAllMonths, selectedMonth, search, categoryId, paymentMethod, typeFilter, startDate, endDate]
  );

  const filteredTotals = useMemo(() => {
    let spent = 0;
    let income = 0;
    for (const tx of filtered) {
      if (tx.type === 'expense') spent += tx.amount;
      else income += tx.amount;
    }
    return { spent, income };
  }, [filtered]);

  const hasActiveFilters = Boolean(
    search.trim() ||
      categoryId !== 'all' ||
      paymentMethod !== 'all' ||
      typeFilter !== 'all' ||
      startDate ||
      endDate ||
      scopeAllMonths
  );

  const resetFilters = () => {
    setSearch('');
    setCategoryId('all');
    setPaymentMethod('all');
    setTypeFilter('all');
    setStartDate('');
    setEndDate('');
    setScopeAllMonths(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Transactions
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {startDate || endDate
              ? 'Showing custom date range'
              : scopeAllMonths
                ? 'Showing all recorded months'
                : `Showing ${formatMonthLabel(selectedMonth)}`}{' '}
            · {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onAddTransaction('income')}
            className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            Add income
          </button>
          <button
            type="button"
            onClick={() => onAddTransaction('expense')}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add expense
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <section
        aria-label="Filter transactions"
        className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
          {/* Search by note */}
          <div className="md:col-span-5">
            <label
              htmlFor="tx-search"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Search by note
            </label>
            <div className="relative mt-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="tx-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search groceries, rent, coffee..."
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white py-2 pr-9 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search query"
                  className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Category Filter */}
          <div className="md:col-span-4">
            <label
              htmlFor="tx-filter-category"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Category
            </label>
            <select
              id="tx-filter-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-teal-400"
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name} ({cat.type})
                </option>
              ))}
            </select>
          </div>

          {/* Payment Method Filter */}
          <div className="md:col-span-3">
            <label
              htmlFor="tx-filter-method"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Payment method
            </label>
            <select
              id="tx-filter-method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod | 'all')}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-teal-400"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m === 'all' ? 'All methods' : m}
                </option>
              ))}
            </select>
          </div>

          {/* Type Segmented Filter */}
          <div className="md:col-span-4">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Type
            </span>
            <div
              className="mt-1 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80"
              role="group"
              aria-label="Filter by transaction type"
            >
              {(['all', 'expense', 'income'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  aria-pressed={typeFilter === t}
                  className={`min-h-[34px] rounded-lg px-2 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                    typeFilter === t
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {t === 'all' ? 'All' : t}
                </button>
              ))}
            </div>
          </div>

          {/* Date Range */}
          <div className="md:col-span-3">
            <label
              htmlFor="tx-date-from"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              From date
            </label>
            <input
              id="tx-date-from"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-teal-400"
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="tx-date-to"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              To date
            </label>
            <input
              id="tx-date-to"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-teal-400"
            />
          </div>

          {/* Scope + Reset */}
          <div className="flex items-end gap-2 md:col-span-2">
            <button
              type="button"
              onClick={() => setScopeAllMonths((prev) => !prev)}
              aria-pressed={scopeAllMonths}
              className={`min-h-[42px] flex-1 rounded-xl border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                scopeAllMonths
                  ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-300'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {scopeAllMonths ? 'All months' : formatMonthLabel(selectedMonth, true)}
            </button>
          </div>
        </div>

        {/* Filter Summary Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs dark:border-slate-800/80">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600 dark:text-slate-400">
            <span>
              Expenses:{' '}
              <strong className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                {formatCurrency(filteredTotals.spent, currency)}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Income:{' '}
              <strong className="font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                {formatCurrency(filteredTotals.income, currency)}
              </strong>
            </span>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 font-medium text-teal-700 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset filters
            </button>
          )}
        </div>
      </section>

      {/* Transaction List */}
      <section
        aria-label="Transaction list"
        className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
      >
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {hasActiveFilters ? 'No matching transactions' : 'No transactions recorded'}
            </p>
            <p className="mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              {hasActiveFilters
                ? 'Try clearing your search or broadening your category and date filters.'
                : `Add an expense or income entry for ${formatMonthLabel(selectedMonth)} to get started.`}
            </p>
            <div className="mt-5 flex items-center gap-3">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Clear filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onAddTransaction('expense')}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add expense
                </button>
              )}
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80" data-testid="transactions-list">
            {filtered.map((tx) => {
              const cat = catMap.get(tx.categoryId);
              const catName = cat?.name ?? 'Other';
              const catColor = cat?.color ?? '#64748B';
              const displayTitle = tx.note || catName;
              const isIncome = tx.type === 'income';

              return (
                <li
                  key={tx.id}
                  className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between dark:hover:bg-slate-800/40"
                >
                  <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
                    <span
                      className="mt-1.5 h-3 w-3 shrink-0 rounded-[3px] sm:mt-0"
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
                        {tx.type === 'income' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-emerald-700 dark:text-emerald-400">
                              Income
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pl-6 sm:justify-end sm:pl-0">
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

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditTransaction(tx)}
                        aria-label={`Edit "${displayTitle}"`}
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(tx)}
                        aria-label={`Delete "${displayTitle}"`}
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:text-slate-400 dark:hover:bg-red-950/60 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete transaction?"
        description={
          pendingDelete
            ? `This will permanently remove "${pendingDelete.note || catMap.get(pendingDelete.categoryId)?.name || 'this transaction'}" (${formatCurrency(pendingDelete.amount, currency)}) from your ledger.`
            : ''
        }
        confirmLabel="Delete transaction"
        tone="danger"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            onDeleteTransaction(pendingDelete);
            setPendingDelete(null);
          }
        }}
      />
    </div>
  );
}
