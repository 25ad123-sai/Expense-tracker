export type TransactionType = 'expense' | 'income';

export type PaymentMethod = 'Cash' | 'Card' | 'UPI' | 'Other';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'JPY' | 'AUD' | 'CAD';

export type ThemeMode = 'light' | 'dark';

export type NavTab = 'dashboard' | 'transactions' | 'budget' | 'settings';

export type RecurringFrequency = 'weekly' | 'monthly';

export interface Category {
  id: string;
  name: string;
  color: string;
  type: TransactionType;
  isDefault?: boolean;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  date: string; // YYYY-MM-DD
  note: string;
  paymentMethod: PaymentMethod;
  recurringId?: string;
  createdAt: string; // ISO timestamp for stable newest-first ordering
}

export interface BudgetConfig {
  overallMonthly: number;
  byCategory: Record<string, number>;
}

export interface RecurringRule {
  id: string;
  title: string;
  amount: number;
  categoryId: string;
  paymentMethod: PaymentMethod;
  frequency: RecurringFrequency;
  startDate: string; // YYYY-MM-DD
  lastGeneratedDate: string | null; // YYYY-MM-DD
  active: boolean;
}

export interface AppState {
  transactions: Transaction[];
  categories: Category[];
  budgets: BudgetConfig;
  recurringRules: RecurringRule[];
  currency: CurrencyCode;
  theme: ThemeMode;
  seeded: boolean;
}

export interface TransactionFilters {
  monthKey?: string; // YYYY-MM, optional if custom date range is active
  search: string;
  categoryId: string; // 'all' or categoryId
  paymentMethod: PaymentMethod | 'all';
  type: TransactionType | 'all';
  startDate: string; // YYYY-MM-DD or ''
  endDate: string; // YYYY-MM-DD or ''
}

export interface ToastMessage {
  id: string;
  title: string;
  tone: 'success' | 'info' | 'danger';
}
