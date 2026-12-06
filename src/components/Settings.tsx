import { useRef, useState } from 'react';
import {
  Database,
  Download,
  Moon,
  Plus,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Category, CurrencyCode, ThemeMode, TransactionType } from '../types';
import { CURRENCY_LIST, formatCurrency } from '../utils/format';
import { validateCategoryInput } from '../utils/validation';
import { ConfirmDialog } from './ConfirmDialog';

interface SettingsProps {
  currency: CurrencyCode;
  theme: ThemeMode;
  categories: Category[];
  transactionCount: number;
  onCurrencyChange: (currency: CurrencyCode) => void;
  onThemeChange: (theme: ThemeMode) => void;
  onAddCategory: (category: Omit<Category, 'id'>) => void;
  onDeleteCategory: (id: string) => void;
  onExportCsv: () => void;
  onImportCsv: (csvText: string) => { imported: number; skipped: number; errors: string[] };
  onLoadSampleData: () => void;
  onClearAllData: () => void;
}

const COLOR_PRESETS = [
  '#0F766E',
  '#2563EB',
  '#7C3AED',
  '#DB2777',
  '#EA580C',
  '#D97706',
  '#059669',
  '#DC2626',
  '#0891B2',
  '#4F46E5',
];

export function Settings({
  currency,
  theme,
  categories,
  transactionCount,
  onCurrencyChange,
  onThemeChange,
  onAddCategory,
  onDeleteCategory,
  onExportCsv,
  onImportCsv,
  onLoadSampleData,
  onClearAllData,
}: SettingsProps) {
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<TransactionType>('expense');
  const [catColor, setCatColor] = useState('#0F766E');
  const [catError, setCatError] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const incomeCategories = categories.filter((c) => c.type === 'income');

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateCategoryInput(catName, catColor, categories, catType);
    if (!res.valid) {
      setCatError(res.error ?? 'Invalid category.');
      return;
    }
    setCatError('');
    onAddCategory({
      name: catName.trim(),
      color: catColor,
      type: catType,
      isDefault: false,
    });
    setCatName('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = onImportCsv(text);
      if (result.imported > 0) {
        setImportFeedback(
          `Imported ${result.imported} ${result.imported === 1 ? 'transaction' : 'transactions'}${
            result.skipped > 0 ? ` (${result.skipped} skipped)` : ''
          }.`
        );
      } else {
        setImportFeedback(result.errors[0] ?? 'No valid transactions found in CSV file.');
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Configure currency formatting, appearance, custom categories, and local data backup.
        </p>
      </div>

      {/* Preferences: Currency & Theme */}
      <section
        aria-label="General preferences"
        className="grid grid-cols-1 gap-6 lg:grid-cols-2"
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Currency
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            All charts, budgets, and ledger amounts format using your selected currency locale.
          </p>
          <div className="mt-4">
            <label
              htmlFor="settings-currency"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Display currency
            </label>
            <select
              id="settings-currency"
              value={currency}
              onChange={(e) => onCurrencyChange(e.target.value as CurrencyCode)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {CURRENCY_LIST.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
            <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
              Preview:{' '}
              <span className="font-mono font-medium text-slate-900 tabular-nums dark:text-slate-100">
                {formatCurrency(124500.75, currency)}
              </span>
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Appearance
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Switch between crisp daylight and low-glare dark surfaces.
          </p>
          <div
            className="mt-4 grid grid-cols-2 gap-2.5"
            role="group"
            aria-label="Color theme"
          >
            <button
              type="button"
              onClick={() => onThemeChange('light')}
              aria-pressed={theme === 'light'}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                theme === 'light'
                  ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Sun className="h-4 w-4" aria-hidden="true" />
              Light mode
            </button>
            <button
              type="button"
              onClick={() => onThemeChange('dark')}
              aria-pressed={theme === 'dark'}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                theme === 'dark'
                  ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Moon className="h-4 w-4" aria-hidden="true" />
              Dark mode
            </button>
          </div>
        </div>
      </section>

      {/* Custom Categories */}
      <section
        aria-label="Categories manager"
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Categories
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Add custom expense or income categories with a color for charts and transaction rows.
        </p>

        <form
          onSubmit={handleAddCategory}
          noValidate
          className="mt-4 grid grid-cols-1 gap-3 border-b border-slate-100 pb-5 md:grid-cols-12 dark:border-slate-800"
        >
          <div className="md:col-span-4">
            <label
              htmlFor="new-category-name"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Category name
            </label>
            <input
              id="new-category-name"
              type="text"
              maxLength={28}
              placeholder="e.g., Pets, Travel, Subscriptions"
              value={catName}
              onChange={(e) => {
                setCatName(e.target.value);
                if (catError) setCatError('');
              }}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="new-category-type"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Type
            </label>
            <select
              id="new-category-type"
              value={catType}
              onChange={(e) => setCatType(e.target.value as TransactionType)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>

          <div className="md:col-span-4">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Color
            </span>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              {COLOR_PRESETS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setCatColor(hex)}
                  aria-label={`Select color ${hex}`}
                  aria-pressed={catColor.toLowerCase() === hex.toLowerCase()}
                  className={`h-7 w-7 rounded-lg transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
                    catColor.toLowerCase() === hex.toLowerCase()
                      ? 'ring-2 ring-slate-900 ring-offset-2 dark:ring-slate-100 dark:ring-offset-slate-900'
                      : ''
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
              <label className="relative flex h-7 w-7 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-slate-300 dark:border-slate-700">
                <span className="sr-only">Custom category color</span>
                <input
                  type="color"
                  value={catColor}
                  onChange={(e) => setCatColor(e.target.value)}
                  className="h-9 w-9 cursor-pointer border-0 p-0"
                />
              </label>
            </div>
          </div>

          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add category
            </button>
          </div>
        </form>

        {catError && (
          <p role="alert" className="mt-2.5 text-xs font-medium text-red-600 dark:text-red-400">
            {catError}
          </p>
        )}

        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Expense categories ({expenseCategories.length})
            </h3>
            <ul className="mt-2.5 divide-y divide-slate-100 dark:divide-slate-800/80">
              {expenseCategories.map((cat) => (
                <li key={cat.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 rounded-[3px]"
                      style={{ backgroundColor: cat.color }}
                      aria-hidden="true"
                    />
                    <span className="text-slate-800 dark:text-slate-200">{cat.name}</span>
                  </div>
                  {cat.isDefault ? (
                    <span className="text-xs text-slate-400 dark:text-slate-500">Default</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onDeleteCategory(cat.id)}
                      aria-label={`Remove category "${cat.name}"`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/60 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Income categories ({incomeCategories.length})
            </h3>
            <ul className="mt-2.5 divide-y divide-slate-100 dark:divide-slate-800/80">
              {incomeCategories.map((cat) => (
                <li key={cat.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 rounded-[3px]"
                      style={{ backgroundColor: cat.color }}
                      aria-hidden="true"
                    />
                    <span className="text-slate-800 dark:text-slate-200">{cat.name}</span>
                  </div>
                  {cat.isDefault ? (
                    <span className="text-xs text-slate-400 dark:text-slate-500">Default</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onDeleteCategory(cat.id)}
                      aria-label={`Remove category "${cat.name}"`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/60 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* CSV Import / Export & Local Storage Management */}
      <section
        aria-label="Data import, export, and reset"
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Data backup & storage
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Your ledger is saved automatically in your browser ({transactionCount} total{' '}
          {transactionCount === 1 ? 'transaction' : 'transactions'}). Export or import CSV files
          anytime.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Import CSV
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            aria-label="Import transactions CSV file"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={onLoadSampleData}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Database className="h-4 w-4" aria-hidden="true" />
            Load sample data
          </button>

          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-red-200 bg-red-50/70 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-400 dark:hover:bg-red-950 whitespace-nowrap"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Clear all data
          </button>
        </div>

        {importFeedback && (
          <p className="mt-3 text-xs font-medium text-teal-700 dark:text-teal-400" role="status">
            {importFeedback}
          </p>
        )}

        <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
          CSV format: <span className="font-mono">Date, Type, Amount, Category, Payment Method, Note</span> (dates as{' '}
          <span className="font-mono">YYYY-MM-DD</span>).
        </p>
      </section>

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear all data?"
        description="This will remove all transactions, custom budgets, and recurring rules from local storage. You can reload sample data later if needed."
        confirmLabel="Clear all data"
        tone="danger"
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          onClearAllData();
          setConfirmClearOpen(false);
        }}
      />
    </div>
  );
}
