import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, Plus, Repeat, Trash2 } from 'lucide-react';
import type {
  BudgetConfig,
  Category,
  CurrencyCode,
  PaymentMethod,
  RecurringFrequency,
  RecurringRule,
  Transaction,
} from '../types';
import { calculateBudgetProgress, calculateCategoryBreakdown } from '../utils/analytics';
import {
  CURRENCIES,
  formatCurrency,
  formatMonthLabel,
  formatShortDate,
  getTodayIso,
} from '../utils/format';
import { getNextDueDate } from '../utils/recurring';
import { validateBudgetAmount, validateRecurringInput } from '../utils/validation';
import { ConfirmDialog } from './ConfirmDialog';

interface BudgetPanelProps {
  transactions: Transaction[];
  categories: Category[];
  budgets: BudgetConfig;
  recurringRules: RecurringRule[];
  selectedMonth: string;
  totalSpent: number;
  currency: CurrencyCode;
  onUpdateBudgets: (next: BudgetConfig) => void;
  onAddRecurringRule: (rule: Omit<RecurringRule, 'id' | 'lastGeneratedDate' | 'active'>) => void;
  onToggleRecurringRule: (id: string) => void;
  onDeleteRecurringRule: (id: string) => void;
}

const PAYMENT_METHODS: PaymentMethod[] = ['UPI', 'Card', 'Cash', 'Other'];

function ProgressBar({
  percent,
  status,
  label,
}: {
  percent: number;
  status: 'normal' | 'warning' | 'exceeded';
  label: string;
}) {
  const barColor =
    status === 'exceeded'
      ? 'bg-red-600 dark:bg-red-500'
      : status === 'warning'
        ? 'bg-amber-500 dark:bg-amber-400'
        : 'bg-teal-600 dark:bg-teal-400';

  return (
    <div
      className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-300 ${barColor}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

export function BudgetPanel({
  transactions,
  categories,
  budgets,
  recurringRules,
  selectedMonth,
  totalSpent,
  currency,
  onUpdateBudgets,
  onAddRecurringRule,
  onToggleRecurringRule,
  onDeleteRecurringRule,
}: BudgetPanelProps) {
  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense'),
    [categories]
  );

  const [overallInput, setOverallInput] = useState(
    budgets.overallMonthly > 0 ? String(budgets.overallMonthly) : ''
  );
  const [overallError, setOverallError] = useState('');

  const [categoryInputs, setCategoryInputs] = useState<Record<string, string>>({});
  const [categoryErrors, setCategoryErrors] = useState<Record<string, string>>({});

  // Recurring expense form state
  const [recTitle, setRecTitle] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recCategoryId, setRecCategoryId] = useState(expenseCategories[0]?.id ?? 'cat_bills');
  const [recMethod, setRecMethod] = useState<PaymentMethod>('UPI');
  const [recFrequency, setRecFrequency] = useState<RecurringFrequency>('monthly');
  const [recStartDate, setRecStartDate] = useState(getTodayIso());
  const [recErrors, setRecErrors] = useState<Record<string, string>>({});
  const [pendingDeleteRule, setPendingDeleteRule] = useState<RecurringRule | null>(null);

  useEffect(() => {
    setOverallInput(budgets.overallMonthly > 0 ? String(budgets.overallMonthly) : '');
    const nextInputs: Record<string, string> = {};
    for (const cat of expenseCategories) {
      const val = budgets.byCategory[cat.id];
      nextInputs[cat.id] = val && val > 0 ? String(val) : '';
    }
    setCategoryInputs(nextInputs);
  }, [budgets, expenseCategories]);

  useEffect(() => {
    if (!expenseCategories.some((c) => c.id === recCategoryId)) {
      setRecCategoryId(expenseCategories[0]?.id ?? '');
    }
  }, [expenseCategories, recCategoryId]);

  const breakdownMap = useMemo(() => {
    const items = calculateCategoryBreakdown(transactions, categories, selectedMonth);
    return new Map(items.map((item) => [item.categoryId, item.amount]));
  }, [transactions, categories, selectedMonth]);

  const overallProgress = calculateBudgetProgress(totalSpent, budgets.overallMonthly);
  const currencySymbol = CURRENCIES[currency]?.symbol ?? '₹';

  const handleSaveOverall = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateBudgetAmount(overallInput);
    if (!res.valid || res.value === undefined) {
      setOverallError(res.error ?? 'Invalid budget amount.');
      return;
    }
    setOverallError('');
    onUpdateBudgets({
      ...budgets,
      overallMonthly: res.value,
    });
  };

  const handleSaveCategoryBudget = (catId: string) => {
    const raw = categoryInputs[catId] ?? '';
    const res = validateBudgetAmount(raw);
    if (!res.valid || res.value === undefined) {
      setCategoryErrors((prev) => ({ ...prev, [catId]: res.error ?? 'Invalid amount.' }));
      return;
    }
    setCategoryErrors((prev) => ({ ...prev, [catId]: '' }));
    const nextByCat = { ...budgets.byCategory };
    if (res.value <= 0) {
      delete nextByCat[catId];
    } else {
      nextByCat[catId] = res.value;
    }
    onUpdateBudgets({
      ...budgets,
      byCategory: nextByCat,
    });
  };

  const handleCreateRecurring = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateRecurringInput({
      title: recTitle,
      amount: recAmount,
      categoryId: recCategoryId,
      frequency: recFrequency,
      startDate: recStartDate,
    });
    if (!res.valid || res.parsedAmount === undefined) {
      setRecErrors(res.errors);
      return;
    }
    setRecErrors({});
    onAddRecurringRule({
      title: recTitle.trim(),
      amount: res.parsedAmount,
      categoryId: recCategoryId,
      paymentMethod: recMethod,
      frequency: recFrequency,
      startDate: recStartDate,
    });
    setRecTitle('');
    setRecAmount('');
  };

  const statusText = (status: 'normal' | 'warning' | 'exceeded', rawPercent: number) => {
    if (status === 'exceeded') return `Over budget · ${rawPercent}%`;
    if (status === 'warning') return `Near limit · ${rawPercent}%`;
    return `On track · ${rawPercent}%`;
  };

  const statusColorClass = (status: 'normal' | 'warning' | 'exceeded') => {
    if (status === 'exceeded') return 'text-red-600 dark:text-red-400';
    if (status === 'warning') return 'text-amber-600 dark:text-amber-400';
    return 'text-teal-700 dark:text-teal-400';
  };

  const catMap = new Map(categories.map((c) => [c.id, c]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Budgets & recurring bills
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Track monthly limits for {formatMonthLabel(selectedMonth)}. Progress bars warn in amber at
          80% and alert in red at 100%.
        </p>
      </div>

      {/* Overall Monthly Budget */}
      <section
        aria-label="Overall monthly budget"
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Overall monthly budget
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Spent{' '}
              <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                {formatCurrency(totalSpent, currency)}
              </span>
              {budgets.overallMonthly > 0 && (
                <>
                  {' '}
                  of{' '}
                  <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {formatCurrency(budgets.overallMonthly, currency)}
                  </span>
                </>
              )}
            </p>
          </div>

          <form onSubmit={handleSaveOverall} noValidate className="flex flex-wrap items-start gap-2.5">
            <div>
              <label htmlFor="overall-budget-input" className="sr-only">
                Overall monthly budget amount
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 font-mono text-sm text-slate-500">
                  {currencySymbol}
                </span>
                <input
                  id="overall-budget-input"
                  type="number"
                  min="0"
                  step="any"
                  placeholder="Set limit"
                  value={overallInput}
                  onChange={(e) => {
                    setOverallInput(e.target.value);
                    if (overallError) setOverallError('');
                  }}
                  className="min-h-[42px] w-44 rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-8 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              {overallError && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                  {overallError}
                </p>
              )}
            </div>
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 whitespace-nowrap"
            >
              Save budget
            </button>
          </form>
        </div>

        {budgets.overallMonthly > 0 ? (
          <div className="mt-5 space-y-2" data-testid="overall-budget-progress">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className={statusColorClass(overallProgress.status)}>
                {statusText(overallProgress.status, overallProgress.rawPercent)}
              </span>
              <span className="font-mono text-slate-600 tabular-nums dark:text-slate-400">
                {overallProgress.remaining >= 0
                  ? `${formatCurrency(overallProgress.remaining, currency)} remaining`
                  : `${formatCurrency(Math.abs(overallProgress.remaining), currency)} over limit`}
              </span>
            </div>
            <ProgressBar
              percent={overallProgress.percent}
              status={overallProgress.status}
              label={`Overall budget ${overallProgress.rawPercent}% used`}
            />
          </div>
        ) : (
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            No overall budget set yet. Enter an amount above to enable progress alerts.
          </p>
        )}
      </section>

      {/* Per-category Budgets */}
      <section
        aria-label="Category budgets"
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Per-category budgets
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Optional monthly limits per category. Leave blank or 0 to remove a limit.
          </p>
        </div>

        <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {expenseCategories.map((cat) => {
            const spent = breakdownMap.get(cat.id) ?? 0;
            const limit = budgets.byCategory[cat.id] ?? 0;
            const progress = calculateBudgetProgress(spent, limit);
            const error = categoryErrors[cat.id];

            return (
              <li key={cat.id} className="py-4 first:pt-1 last:pb-1">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-3 w-3 shrink-0 rounded-[3px]"
                        style={{ backgroundColor: cat.color }}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {cat.name}
                      </span>
                      {limit > 0 && (
                        <>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                            ·
                          </span>
                          <span className={`text-xs font-medium ${statusColorClass(progress.status)}`}>
                            {statusText(progress.status, progress.rawPercent)}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="mt-1 pl-5.5 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      Spent {formatCurrency(spent, currency)}
                      {limit > 0 ? ` / ${formatCurrency(limit, currency)}` : ' · No limit set'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pl-5.5 sm:pl-0">
                    <div className="relative">
                      <label htmlFor={`cat-budget-${cat.id}`} className="sr-only">
                        {cat.name} monthly budget
                      </label>
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5 font-mono text-xs text-slate-500">
                        {currencySymbol}
                      </span>
                      <input
                        id={`cat-budget-${cat.id}`}
                        type="number"
                        min="0"
                        step="any"
                        placeholder="No limit"
                        value={categoryInputs[cat.id] ?? ''}
                        onChange={(e) => {
                          setCategoryInputs((prev) => ({ ...prev, [cat.id]: e.target.value }));
                          if (error) setCategoryErrors((prev) => ({ ...prev, [cat.id]: '' }));
                        }}
                        className="min-h-[38px] w-32 rounded-lg border border-slate-300 bg-white py-1.5 pr-2.5 pl-7 font-mono text-xs text-slate-900 tabular-nums focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveCategoryBudget(cat.id)}
                      aria-label={`Save ${cat.name} budget`}
                      className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      Save
                    </button>
                  </div>
                </div>

                {error && (
                  <p role="alert" className="mt-1.5 pl-5.5 text-xs font-medium text-red-600 dark:text-red-400">
                    {error}
                  </p>
                )}

                {limit > 0 && (
                  <div className="mt-3 pl-5.5">
                    <ProgressBar
                      percent={progress.percent}
                      status={progress.status}
                      label={`${cat.name} budget ${progress.rawPercent}% used`}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Recurring Expenses */}
      <section
        aria-label="Recurring expenses"
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mb-5 flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-400">
            <Repeat className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Recurring expenses
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Weekly and monthly bills that automatically log to your ledger when due.
            </p>
          </div>
        </div>

        {/* Add Recurring Form */}
        <form
          onSubmit={handleCreateRecurring}
          noValidate
          className="grid grid-cols-1 gap-3 border-b border-slate-100 pb-5 sm:grid-cols-2 lg:grid-cols-12 dark:border-slate-800"
        >
          <div className="lg:col-span-3">
            <label
              htmlFor="rec-title"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Title
            </label>
            <input
              id="rec-title"
              type="text"
              placeholder="e.g., Internet bill"
              value={recTitle}
              onChange={(e) => {
                setRecTitle(e.target.value);
                if (recErrors.title) setRecErrors((p) => ({ ...p, title: '' }));
              }}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            {recErrors.title && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                {recErrors.title}
              </p>
            )}
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="rec-amount"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Amount
            </label>
            <div className="relative mt-1">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 font-mono text-xs text-slate-500">
                {currencySymbol}
              </span>
              <input
                id="rec-amount"
                type="number"
                min="0.01"
                step="any"
                placeholder="0"
                value={recAmount}
                onChange={(e) => {
                  setRecAmount(e.target.value);
                  if (recErrors.amount) setRecErrors((p) => ({ ...p, amount: '' }));
                }}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-7 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            {recErrors.amount && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                {recErrors.amount}
              </p>
            )}
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="rec-category"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Category
            </label>
            <select
              id="rec-category"
              value={recCategoryId}
              onChange={(e) => setRecCategoryId(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {expenseCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="rec-frequency"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Frequency & method
            </label>
            <div className="mt-1 grid grid-cols-2 gap-1.5">
              <select
                id="rec-frequency"
                aria-label="Recurring frequency"
                value={recFrequency}
                onChange={(e) => setRecFrequency(e.target.value as RecurringFrequency)}
                className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="monthly">Monthly</option>
                <option value="weekly">Weekly</option>
              </select>
              <select
                aria-label="Recurring payment method"
                value={recMethod}
                onChange={(e) => setRecMethod(e.target.value as PaymentMethod)}
                className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="rec-start"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Start date
            </label>
            <input
              id="rec-start"
              type="date"
              value={recStartDate}
              onChange={(e) => setRecStartDate(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="flex items-end lg:col-span-1">
            <button
              type="submit"
              aria-label="Add recurring expense"
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-1 rounded-xl bg-teal-700 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </form>

        {/* Active Recurring Rules List */}
        {recurringRules.length === 0 ? (
          <p className="pt-5 text-sm text-slate-500 dark:text-slate-400">
            No recurring expenses scheduled yet. Add rent, subscriptions, or weekly deliveries above.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 pt-2 dark:divide-slate-800/80">
            {recurringRules.map((rule) => {
              const cat = catMap.get(rule.categoryId);
              const nextDue = getNextDueDate(rule);
              return (
                <li
                  key={rule.id}
                  className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="h-3 w-3 shrink-0 rounded-[3px]"
                      style={{ backgroundColor: cat?.color ?? '#64748B' }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {rule.title}
                        {!rule.active && (
                          <span className="ml-2 text-xs font-normal text-slate-400">Paused</span>
                        )}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className="capitalize">{rule.frequency}</span>
                        <span aria-hidden="true">·</span>
                        <span>{cat?.name ?? 'Other'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rule.paymentMethod}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Next due {formatShortDate(nextDue)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pl-6 sm:justify-end sm:pl-0">
                    <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                      {formatCurrency(rule.amount, currency)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onToggleRecurringRule(rule.id)}
                        aria-label={
                          rule.active
                            ? `Pause recurring expense "${rule.title}"`
                            : `Resume recurring expense "${rule.title}"`
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      >
                        {rule.active ? (
                          <Pause className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Play className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteRule(rule)}
                        aria-label={`Delete recurring expense "${rule.title}"`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/60 dark:hover:text-red-400"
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
        open={Boolean(pendingDeleteRule)}
        title="Delete recurring expense?"
        description={
          pendingDeleteRule
            ? `Stop auto-adding "${pendingDeleteRule.title}" (${formatCurrency(pendingDeleteRule.amount, currency)} ${pendingDeleteRule.frequency})? Past transactions already logged will remain.`
            : ''
        }
        confirmLabel="Delete recurring rule"
        tone="danger"
        onCancel={() => setPendingDeleteRule(null)}
        onConfirm={() => {
          if (pendingDeleteRule) {
            onDeleteRecurringRule(pendingDeleteRule.id);
            setPendingDeleteRule(null);
          }
        }}
      />
    </div>
  );
}
