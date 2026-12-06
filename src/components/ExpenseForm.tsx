import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type {
  Category,
  CurrencyCode,
  PaymentMethod,
  Transaction,
  TransactionType,
} from '../types';
import { CURRENCIES, getTodayIso } from '../utils/format';
import { validateTransactionInput } from '../utils/validation';

interface ExpenseFormProps {
  open: boolean;
  categories: Category[];
  currency: CurrencyCode;
  editingTransaction: Transaction | null;
  defaultType?: TransactionType;
  onClose: () => void;
  onSubmit: (payload: {
    id?: string;
    type: TransactionType;
    amount: number;
    categoryId: string;
    date: string;
    note: string;
    paymentMethod: PaymentMethod;
  }) => void;
}

const PAYMENT_METHODS: PaymentMethod[] = ['UPI', 'Card', 'Cash', 'Other'];

export function ExpenseForm({
  open,
  categories,
  currency,
  editingTransaction,
  defaultType = 'expense',
  onClose,
  onSubmit,
}: ExpenseFormProps) {
  const [type, setType] = useState<TransactionType>(defaultType);
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(getTodayIso());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const amountInputRef = useRef<HTMLInputElement>(null);

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(String(editingTransaction.amount));
      setCategoryId(editingTransaction.categoryId);
      setDate(editingTransaction.date);
      setPaymentMethod(editingTransaction.paymentMethod);
      setNote(editingTransaction.note);
    } else {
      const nextType = defaultType;
      setType(nextType);
      setAmount('');
      const firstCat = categories.find((c) => c.type === nextType);
      setCategoryId(firstCat?.id ?? '');
      setDate(getTodayIso());
      setPaymentMethod('UPI');
      setNote('');
    }
    const timer = window.setTimeout(() => {
      amountInputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [open, editingTransaction, defaultType, categories]);

  useEffect(() => {
    if (!open) return;
    if (!filteredCategories.some((c) => c.id === categoryId)) {
      setCategoryId(filteredCategories[0]?.id ?? '');
    }
  }, [filteredCategories, categoryId, open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const currencySymbol = CURRENCIES[currency]?.symbol ?? '₹';

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateTransactionInput({
      amount,
      categoryId,
      date,
      paymentMethod,
      type,
    });

    if (!validation.valid || validation.parsedAmount === undefined) {
      setErrors(validation.errors);
      return;
    }

    onSubmit({
      id: editingTransaction?.id,
      type,
      amount: validation.parsedAmount,
      categoryId,
      date,
      note: note.trim(),
      paymentMethod,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-6 shadow-xl sm:max-w-lg sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />
        <div className="flex items-center justify-between gap-4">
          <h2
            id="expense-form-title"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            {editingTransaction
              ? editingTransaction.type === 'income'
                ? 'Edit income'
                : 'Edit expense'
              : type === 'income'
                ? 'Add income'
                : 'Add expense'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close transaction form"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Expense / Income Segmented Toggle */}
        <div
          className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80"
          role="group"
          aria-label="Transaction type"
        >
          <button
            type="button"
            onClick={() => {
              setType('expense');
              setErrors((prev) => ({ ...prev, categoryId: '' }));
            }}
            aria-pressed={type === 'expense'}
            className={`min-h-[40px] rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              type === 'expense'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Expense
          </button>
          <button
            type="button"
            onClick={() => {
              setType('income');
              setErrors((prev) => ({ ...prev, categoryId: '' }));
            }}
            aria-pressed={type === 'income'}
            className={`min-h-[40px] rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              type === 'income'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Income
          </button>
        </div>

        <form onSubmit={handleFormSubmit} noValidate className="mt-5 space-y-4">
          {/* Amount */}
          <div>
            <label
              htmlFor="tx-amount"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Amount
            </label>
            <div className="relative mt-1.5">
              <span
                className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 font-mono text-base font-medium text-slate-500 dark:text-slate-400"
                aria-hidden="true"
              >
                {currencySymbol}
              </span>
              <input
                ref={amountInputRef}
                id="tx-amount"
                name="amount"
                type="number"
                inputMode="decimal"
                step="any"
                min="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (errors.amount) setErrors((prev) => ({ ...prev, amount: '' }));
                }}
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={errors.amount ? 'tx-amount-error' : undefined}
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-9 font-mono text-base text-slate-900 tabular-nums transition-colors placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400"
              />
            </div>
            {errors.amount && (
              <p id="tx-amount-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.amount}
              </p>
            )}
          </div>

          {/* Category + Date */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tx-category"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Category
              </label>
              <select
                id="tx-category"
                name="categoryId"
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  if (errors.categoryId) setErrors((prev) => ({ ...prev, categoryId: '' }));
                }}
                aria-invalid={Boolean(errors.categoryId)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-teal-400"
              >
                {filteredCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.categoryId && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.categoryId}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="tx-date"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Date
              </label>
              <input
                id="tx-date"
                name="date"
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (errors.date) setErrors((prev) => ({ ...prev, date: '' }));
                }}
                aria-invalid={Boolean(errors.date)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 transition-colors focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-teal-400"
              />
              {errors.date && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.date}
                </p>
              )}
            </div>
          </div>

          {/* Payment Method */}
          <div>
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Payment method
            </span>
            <div className="mt-1.5 grid grid-cols-4 gap-2" role="group" aria-label="Payment method">
              {PAYMENT_METHODS.map((method) => {
                const active = paymentMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    aria-pressed={active}
                    className={`min-h-[40px] rounded-xl border px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-300'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {method}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Note */}
          <div>
            <label
              htmlFor="tx-note"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Note <span className="font-normal text-slate-400 dark:text-slate-500">(optional)</span>
            </label>
            <input
              id="tx-note"
              name="note"
              type="text"
              maxLength={120}
              placeholder={
                type === 'income'
                  ? 'e.g., Monthly salary, freelance milestone'
                  : 'e.g., Groceries, metro recharge, coffee'
              }
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 whitespace-nowrap"
            >
              {editingTransaction
                ? 'Save changes'
                : type === 'income'
                  ? 'Add income'
                  : 'Add expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
