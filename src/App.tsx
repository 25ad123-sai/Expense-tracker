import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  Moon,
  PieChart as PieChartIcon,
  Plus,
  ReceiptText,
  Settings as SettingsIcon,
  Sun,
  Wallet,
} from 'lucide-react';
import type {
  AppState,
  BudgetConfig,
  Category,
  CurrencyCode,
  NavTab,
  PaymentMethod,
  RecurringRule,
  ThemeMode,
  ToastMessage,
  Transaction,
  TransactionType,
} from './types';
import {
  calculateCategoryBreakdown,
  calculateDailySpending,
  calculateLast6MonthsSpending,
  calculateMonthlySummary,
  generateSpendingInsight,
  getAvailableMonths,
  sortTransactionsNewestFirst,
} from './utils/analytics';
import { exportTransactionsToCsv, parseTransactionsFromCsv } from './utils/csv';
import {
  formatMonthLabel,
  getMonthKey,
  getTodayIso,
  shiftMonthKey,
} from './utils/format';
import { processRecurringExpenses } from './utils/recurring';
import { createEmptyState, createSeedState } from './utils/seedData';
import { loadAppState, saveAppState } from './utils/storage';
import { BudgetPanel } from './components/BudgetPanel';
import { Dashboard } from './components/Dashboard';
import { ExpenseForm } from './components/ExpenseForm';
import { ExpenseList } from './components/ExpenseList';
import { Settings } from './components/Settings';
import { ToastContainer } from './components/ToastContainer';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ReceiptText },
  { id: 'budget', label: 'Budget', icon: PieChartIcon },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

export default function App() {
  const todayIso = useMemo(() => getTodayIso(), []);
  const [state, setState] = useState<AppState>(() => {
    const loaded = loadAppState(todayIso);
    const processed = processRecurringExpenses(
      loaded.recurringRules,
      loaded.transactions,
      todayIso
    );
    if (processed.newTransactions.length > 0) {
      return {
        ...loaded,
        transactions: [...processed.newTransactions, ...loaded.transactions],
        recurringRules: processed.updatedRules,
      };
    }
    return loaded;
  });

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getMonthKey(todayIso));
  const [formOpen, setFormOpen] = useState(false);
  const [formDefaultType, setFormDefaultType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastTimersRef = useRef<Map<string, number>>(new Map());

  const pushToast = useCallback((title: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-1), { id, title, tone }]);
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
      toastTimersRef.current.delete(id);
    }, 3600);
    toastTimersRef.current.set(id, timer);
  }, []);

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist to localStorage on every state change
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const availableMonths = useMemo(() => {
    const months = getAvailableMonths(state.transactions, todayIso);
    if (!months.includes(selectedMonth)) {
      return [...months, selectedMonth].sort((a, b) => b.localeCompare(a));
    }
    return months;
  }, [state.transactions, todayIso, selectedMonth]);

  const summary = useMemo(
    () => calculateMonthlySummary(state.transactions, selectedMonth, todayIso),
    [state.transactions, selectedMonth, todayIso]
  );

  const categoryBreakdown = useMemo(
    () => calculateCategoryBreakdown(state.transactions, state.categories, selectedMonth),
    [state.transactions, state.categories, selectedMonth]
  );

  const last6Months = useMemo(
    () => calculateLast6MonthsSpending(state.transactions, selectedMonth),
    [state.transactions, selectedMonth]
  );

  const dailySpending = useMemo(
    () => calculateDailySpending(state.transactions, selectedMonth),
    [state.transactions, selectedMonth]
  );

  const recentTransactions = useMemo(() => {
    const inMonth = state.transactions.filter((tx) => getMonthKey(tx.date) === selectedMonth);
    return sortTransactionsNewestFirst(inMonth).slice(0, 5);
  }, [state.transactions, selectedMonth]);

  const insight = useMemo(
    () => generateSpendingInsight(state.transactions, state.categories, selectedMonth),
    [state.transactions, state.categories, selectedMonth]
  );

  const openAddForm = useCallback((type: TransactionType = 'expense') => {
    setEditingTx(null);
    setFormDefaultType(type);
    setFormOpen(true);
  }, []);

  const openEditForm = useCallback((tx: Transaction) => {
    setEditingTx(tx);
    setFormDefaultType(tx.type);
    setFormOpen(true);
  }, []);

  const handleTransactionSubmit = useCallback(
    (payload: {
      id?: string;
      type: TransactionType;
      amount: number;
      categoryId: string;
      date: string;
      note: string;
      paymentMethod: PaymentMethod;
    }) => {
      if (payload.id) {
        setState((prev) => ({
          ...prev,
          transactions: prev.transactions.map((tx) =>
            tx.id === payload.id
              ? {
                  ...tx,
                  type: payload.type,
                  amount: payload.amount,
                  categoryId: payload.categoryId,
                  date: payload.date,
                  note: payload.note,
                  paymentMethod: payload.paymentMethod,
                }
              : tx
          ),
        }));
        pushToast(payload.type === 'income' ? 'Income updated' : 'Expense updated');
      } else {
        const newTx: Transaction = {
          id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          type: payload.type,
          amount: payload.amount,
          categoryId: payload.categoryId,
          date: payload.date,
          note: payload.note,
          paymentMethod: payload.paymentMethod,
          createdAt: new Date().toISOString(),
        };
        setState((prev) => ({
          ...prev,
          transactions: [newTx, ...prev.transactions],
        }));
        const txMonth = getMonthKey(payload.date);
        if (txMonth !== selectedMonth) {
          setSelectedMonth(txMonth);
        }
        pushToast(payload.type === 'income' ? 'Income added' : 'Expense added');
      }
      setFormOpen(false);
      setEditingTx(null);
    },
    [pushToast, selectedMonth]
  );

  const handleDeleteTransaction = useCallback(
    (tx: Transaction) => {
      setState((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((item) => item.id !== tx.id),
      }));
      pushToast(tx.type === 'income' ? 'Income deleted' : 'Expense deleted', 'danger');
    },
    [pushToast]
  );

  const handleUpdateBudgets = useCallback(
    (next: BudgetConfig) => {
      setState((prev) => ({ ...prev, budgets: next }));
      pushToast('Budget updated');
    },
    [pushToast]
  );

  const handleAddRecurringRule = useCallback(
    (ruleInput: Omit<RecurringRule, 'id' | 'lastGeneratedDate' | 'active'>) => {
      const newRule: RecurringRule = {
        ...ruleInput,
        id: `rule_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        lastGeneratedDate: null,
        active: true,
      };
      setState((prev) => {
        const nextRules = [newRule, ...prev.recurringRules];
        const processed = processRecurringExpenses(nextRules, prev.transactions, todayIso);
        return {
          ...prev,
          recurringRules: processed.updatedRules,
          transactions:
            processed.newTransactions.length > 0
              ? [...processed.newTransactions, ...prev.transactions]
              : prev.transactions,
        };
      });
      pushToast(`Recurring expense "${ruleInput.title}" added`);
    },
    [pushToast, todayIso]
  );

  const handleToggleRecurringRule = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        recurringRules: prev.recurringRules.map((r) =>
          r.id === id ? { ...r, active: !r.active } : r
        ),
      }));
      pushToast('Recurring schedule updated', 'info');
    },
    [pushToast]
  );

  const handleDeleteRecurringRule = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        recurringRules: prev.recurringRules.filter((r) => r.id !== id),
      }));
      pushToast('Recurring expense removed', 'danger');
    },
    [pushToast]
  );

  const handleCurrencyChange = useCallback(
    (currency: CurrencyCode) => {
      setState((prev) => ({ ...prev, currency }));
      pushToast(`Currency set to ${currency}`, 'info');
    },
    [pushToast]
  );

  const handleThemeChange = useCallback((theme: ThemeMode) => {
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const handleAddCategory = useCallback(
    (catInput: Omit<Category, 'id'>) => {
      const newCat: Category = {
        ...catInput,
        id: `cat_custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      };
      setState((prev) => ({
        ...prev,
        categories: [...prev.categories, newCat],
      }));
      pushToast(`Category "${catInput.name}" added`);
    },
    [pushToast]
  );

  const handleDeleteCategory = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.categories.find((c) => c.id === id);
        if (!target || target.isDefault) return prev;
        const fallbackId = target.type === 'income' ? 'inc_other' : 'cat_other';
        const nextByCat = { ...prev.budgets.byCategory };
        delete nextByCat[id];
        return {
          ...prev,
          categories: prev.categories.filter((c) => c.id !== id),
          transactions: prev.transactions.map((tx) =>
            tx.categoryId === id ? { ...tx, categoryId: fallbackId } : tx
          ),
          budgets: {
            ...prev.budgets,
            byCategory: nextByCat,
          },
        };
      });
      pushToast('Custom category removed', 'danger');
    },
    [pushToast]
  );

  const handleExportCsv = useCallback(() => {
    const csv = exportTransactionsToCsv(state.transactions, state.categories);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `clearledger-transactions-${todayIso}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    pushToast('CSV exported');
  }, [state.transactions, state.categories, todayIso, pushToast]);

  const handleImportCsv = useCallback(
    (csvText: string) => {
      const result = parseTransactionsFromCsv(csvText, state.categories);
      if (result.transactions.length > 0) {
        setState((prev) => ({
          ...prev,
          transactions: [...result.transactions, ...prev.transactions],
        }));
        pushToast(
          `Imported ${result.transactions.length} ${
            result.transactions.length === 1 ? 'transaction' : 'transactions'
          }`
        );
      }
      return {
        imported: result.transactions.length,
        skipped: result.skipped,
        errors: result.errors,
      };
    },
    [state.categories, pushToast]
  );

  const handleLoadSampleData = useCallback(() => {
    setState((prev) => {
      const seeded = createSeedState(todayIso);
      return { ...seeded, theme: prev.theme };
    });
    setSelectedMonth(getMonthKey(todayIso));
    pushToast('Sample data loaded', 'info');
  }, [todayIso, pushToast]);

  const handleClearAllData = useCallback(() => {
    setState((prev) => ({
      ...createEmptyState(prev.theme),
      currency: prev.currency,
    }));
    pushToast('All data cleared', 'danger');
  }, [pushToast]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary navigation"
        className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white md:flex dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-6 dark:border-slate-800">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950">
            <Wallet className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            ClearLedger
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-4" aria-label="Main sections">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 px-6 py-4 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Saved locally · {state.currency}
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-screen flex-col md:pl-64">
        {/* Top Bar (Compact 56px mobile / 64px desktop) */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-6 md:h-16 md:px-8 dark:border-slate-800 dark:bg-slate-900/90">
          {/* Mobile Brand */}
          <div className="flex items-center gap-2 md:hidden">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950">
              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              ClearLedger
            </span>
          </div>

          {/* Desktop Section Label */}
          <div className="hidden items-center gap-2 text-sm text-slate-500 md:flex dark:text-slate-400">
            <span className="font-medium text-slate-900 capitalize dark:text-slate-100">
              {activeTab}
            </span>
            <span aria-hidden="true">/</span>
            <span>{formatMonthLabel(selectedMonth)}</span>
          </div>

          {/* Right Controls: Month Selector + Mobile Theme Toggle */}
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-950">
              <button
                type="button"
                onClick={() => setSelectedMonth((m) => shiftMonthKey(m, -1))}
                aria-label="Previous month"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <label htmlFor="month-selector" className="sr-only">
                Select month
              </label>
              <select
                id="month-selector"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="h-8 bg-transparent px-1.5 text-xs font-medium text-slate-800 focus:outline-none sm:px-2 sm:text-sm dark:text-slate-100"
              >
                {availableMonths.map((monthKey) => (
                  <option
                    key={monthKey}
                    value={monthKey}
                    className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {formatMonthLabel(monthKey)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setSelectedMonth((m) => shiftMonthKey(m, 1))}
                aria-label="Next month"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleThemeChange(state.theme === 'dark' ? 'light' : 'dark')}
              aria-label={state.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {state.theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 sm:px-6 md:px-8 md:pb-12">
          {activeTab === 'dashboard' && (
            <Dashboard
              selectedMonth={selectedMonth}
              summary={summary}
              categoryBreakdown={categoryBreakdown}
              last6Months={last6Months}
              dailySpending={dailySpending}
              recentTransactions={recentTransactions}
              categories={state.categories}
              insight={insight}
              currency={state.currency}
              theme={state.theme}
              onAddTransaction={openAddForm}
              onEditTransaction={openEditForm}
              onViewAllTransactions={() => setActiveTab('transactions')}
            />
          )}

          {activeTab === 'transactions' && (
            <ExpenseList
              transactions={state.transactions}
              categories={state.categories}
              selectedMonth={selectedMonth}
              currency={state.currency}
              onAddTransaction={openAddForm}
              onEditTransaction={openEditForm}
              onDeleteTransaction={handleDeleteTransaction}
            />
          )}

          {activeTab === 'budget' && (
            <BudgetPanel
              transactions={state.transactions}
              categories={state.categories}
              budgets={state.budgets}
              recurringRules={state.recurringRules}
              selectedMonth={selectedMonth}
              totalSpent={summary.totalSpent}
              currency={state.currency}
              onUpdateBudgets={handleUpdateBudgets}
              onAddRecurringRule={handleAddRecurringRule}
              onToggleRecurringRule={handleToggleRecurringRule}
              onDeleteRecurringRule={handleDeleteRecurringRule}
            />
          )}

          {activeTab === 'settings' && (
            <Settings
              currency={state.currency}
              theme={state.theme}
              categories={state.categories}
              transactionCount={state.transactions.length}
              onCurrencyChange={handleCurrencyChange}
              onThemeChange={handleThemeChange}
              onAddCategory={handleAddCategory}
              onDeleteCategory={handleDeleteCategory}
              onExportCsv={handleExportCsv}
              onImportCsv={handleImportCsv}
              onLoadSampleData={handleLoadSampleData}
              onClearAllData={handleClearAllData}
            />
          )}
        </main>
      </div>

      {/* Floating Quick-Add "+" Button */}
      <button
        type="button"
        onClick={() => openAddForm('expense')}
        aria-label="Quick add expense"
        className="fixed right-5 bottom-20 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-teal-700 text-white shadow-lg shadow-teal-900/20 transition-transform hover:scale-105 hover:bg-teal-800 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 md:right-7 md:bottom-7 dark:bg-teal-500 dark:text-slate-950 dark:shadow-black/40 dark:hover:bg-teal-400"
      >
        <Plus className="h-6 w-6" aria-hidden="true" />
      </button>

      {/* Mobile Bottom Tab Bar (64px height; combined sticky height 120px = 14.2% of 844px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-30 grid h-16 grid-cols-4 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden dark:border-slate-800 dark:bg-slate-900/95"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
                active
                  ? 'text-teal-700 dark:text-teal-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="text-[11px] font-medium leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Add / Edit Transaction Modal */}
      <ExpenseForm
        open={formOpen}
        categories={state.categories}
        currency={state.currency}
        editingTransaction={editingTx}
        defaultType={formDefaultType}
        onClose={() => {
          setFormOpen(false);
          setEditingTx(null);
        }}
        onSubmit={handleTransactionSubmit}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
