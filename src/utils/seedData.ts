import type { AppState, Category, RecurringRule, Transaction } from '../types';
import { getDaysInMonth, getMonthKey, getTodayIso, pad2, shiftMonthKey } from './format';

export const DEFAULT_EXPENSE_CATEGORIES: Category[] = [
  { id: 'cat_food', name: 'Food', color: '#EA580C', type: 'expense', isDefault: true },
  { id: 'cat_transport', name: 'Transport', color: '#0284C7', type: 'expense', isDefault: true },
  { id: 'cat_rent', name: 'Rent', color: '#7C3AED', type: 'expense', isDefault: true },
  { id: 'cat_bills', name: 'Bills', color: '#D97706', type: 'expense', isDefault: true },
  { id: 'cat_shopping', name: 'Shopping', color: '#DB2777', type: 'expense', isDefault: true },
  { id: 'cat_health', name: 'Health', color: '#059669', type: 'expense', isDefault: true },
  { id: 'cat_entertainment', name: 'Entertainment', color: '#4F46E5', type: 'expense', isDefault: true },
  { id: 'cat_education', name: 'Education', color: '#0891B2', type: 'expense', isDefault: true },
  { id: 'cat_other', name: 'Other', color: '#64748B', type: 'expense', isDefault: true },
];

export const DEFAULT_INCOME_CATEGORIES: Category[] = [
  { id: 'inc_salary', name: 'Salary', color: '#0F766E', type: 'income', isDefault: true },
  { id: 'inc_freelance', name: 'Freelance', color: '#0D9488', type: 'income', isDefault: true },
  { id: 'inc_investments', name: 'Investments', color: '#16A34A', type: 'income', isDefault: true },
  { id: 'inc_other', name: 'Other Income', color: '#64748B', type: 'income', isDefault: true },
];

export const DEFAULT_CATEGORIES: Category[] = [
  ...DEFAULT_EXPENSE_CATEGORIES,
  ...DEFAULT_INCOME_CATEGORIES,
];

function clampedDate(monthKey: string, day: number): string {
  const maxDay = getDaysInMonth(monthKey);
  return `${monthKey}-${pad2(Math.max(1, Math.min(day, maxDay)))}`;
}

export function createEmptyState(theme: 'light' | 'dark' = 'light'): AppState {
  return {
    transactions: [],
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    budgets: {
      overallMonthly: 0,
      byCategory: {},
    },
    recurringRules: [],
    currency: 'INR',
    theme,
    seeded: false,
  };
}

export function createSeedState(todayIso: string = getTodayIso()): AppState {
  const currentMonth = getMonthKey(todayIso);
  const currentDay = Math.max(1, Number(todayIso.slice(8, 10)) || 6);
  const d = (offsetFromToday: number) => {
    const day = Math.max(1, currentDay - offsetFromToday);
    return clampedDate(currentMonth, day);
  };

  const m1 = shiftMonthKey(currentMonth, -1);
  const m2 = shiftMonthKey(currentMonth, -2);
  const m3 = shiftMonthKey(currentMonth, -3);
  const m4 = shiftMonthKey(currentMonth, -4);
  const m5 = shiftMonthKey(currentMonth, -5);

  const transactions: Transaction[] = [
    // Current month (anchored up to today)
    {
      id: 'seed_cur_1',
      type: 'income',
      amount: 85000,
      categoryId: 'inc_salary',
      date: clampedDate(currentMonth, 1),
      note: 'Monthly salary credit',
      paymentMethod: 'Other',
      createdAt: `${clampedDate(currentMonth, 1)}T09:00:00.000Z`,
    },
    {
      id: 'seed_cur_2',
      type: 'income',
      amount: 14500,
      categoryId: 'inc_freelance',
      date: d(2),
      note: 'UI design consultation',
      paymentMethod: 'UPI',
      createdAt: `${d(2)}T15:20:00.000Z`,
    },
    {
      id: 'rec_rule_rent_' + clampedDate(currentMonth, 1),
      type: 'expense',
      amount: 22000,
      categoryId: 'cat_rent',
      date: clampedDate(currentMonth, 1),
      note: 'Apartment Rent (Recurring)',
      paymentMethod: 'UPI',
      recurringId: 'rule_rent',
      createdAt: `${clampedDate(currentMonth, 1)}T08:00:00.000Z`,
    },
    {
      id: 'seed_cur_3',
      type: 'expense',
      amount: 3450,
      categoryId: 'cat_bills',
      date: clampedDate(currentMonth, Math.min(2, currentDay)),
      note: 'BESCOM electricity & fiber broadband',
      paymentMethod: 'UPI',
      createdAt: `${clampedDate(currentMonth, Math.min(2, currentDay))}T11:15:00.000Z`,
    },
    {
      id: 'seed_cur_4',
      type: 'expense',
      amount: 4200,
      categoryId: 'cat_food',
      date: d(3),
      note: 'Weekly groceries & fresh produce',
      paymentMethod: 'UPI',
      createdAt: `${d(3)}T18:30:00.000Z`,
    },
    {
      id: 'seed_cur_5',
      type: 'expense',
      amount: 1850,
      categoryId: 'cat_transport',
      date: d(2),
      note: 'Metro card recharge & cab rides',
      paymentMethod: 'Card',
      createdAt: `${d(2)}T10:05:00.000Z`,
    },
    {
      id: 'seed_cur_6',
      type: 'expense',
      amount: 5400,
      categoryId: 'cat_shopping',
      date: d(2),
      note: 'Running shoes & cotton shirts',
      paymentMethod: 'Card',
      createdAt: `${d(2)}T19:45:00.000Z`,
    },
    {
      id: 'seed_cur_7',
      type: 'expense',
      amount: 2650,
      categoryId: 'cat_food',
      date: d(1),
      note: 'Weekend dinner at Darshini & bakery',
      paymentMethod: 'UPI',
      createdAt: `${d(1)}T20:40:00.000Z`,
    },
    {
      id: 'seed_cur_8',
      type: 'expense',
      amount: 1400,
      categoryId: 'cat_health',
      date: d(1),
      note: 'Pharmacy & annual vitamin check',
      paymentMethod: 'Cash',
      createdAt: `${d(1)}T12:15:00.000Z`,
    },
    {
      id: 'seed_cur_9',
      type: 'expense',
      amount: 1950,
      categoryId: 'cat_food',
      date: d(0),
      note: 'Specialty coffee beans & team lunch',
      paymentMethod: 'UPI',
      createdAt: `${d(0)}T13:10:00.000Z`,
    },
    {
      id: 'seed_cur_10',
      type: 'expense',
      amount: 1200,
      categoryId: 'cat_entertainment',
      date: d(0),
      note: 'IMAX movie tickets & snacks',
      paymentMethod: 'Card',
      createdAt: `${d(0)}T16:45:00.000Z`,
    },
    {
      id: 'seed_cur_11',
      type: 'expense',
      amount: 1800,
      categoryId: 'cat_education',
      date: d(0),
      note: 'TypeScript design patterns course',
      paymentMethod: 'Card',
      createdAt: `${d(0)}T17:15:00.000Z`,
    },

    // Last month (m1) — Food is 7,450 vs 8,800 this month (~18% more on Food!)
    {
      id: 'seed_m1_inc',
      type: 'income',
      amount: 85000,
      categoryId: 'inc_salary',
      date: clampedDate(m1, 1),
      note: 'Monthly salary credit',
      paymentMethod: 'Other',
      createdAt: `${clampedDate(m1, 1)}T09:00:00.000Z`,
    },
    {
      id: 'seed_m1_1',
      type: 'expense',
      amount: 22000,
      categoryId: 'cat_rent',
      date: clampedDate(m1, 1),
      note: 'Apartment Rent',
      paymentMethod: 'UPI',
      createdAt: `${clampedDate(m1, 1)}T08:00:00.000Z`,
    },
    {
      id: 'seed_m1_2',
      type: 'expense',
      amount: 7450,
      categoryId: 'cat_food',
      date: clampedDate(m1, 12),
      note: 'Monthly groceries & dining out',
      paymentMethod: 'UPI',
      createdAt: `${clampedDate(m1, 12)}T14:00:00.000Z`,
    },
    {
      id: 'seed_m1_3',
      type: 'expense',
      amount: 3200,
      categoryId: 'cat_bills',
      date: clampedDate(m1, 5),
      note: 'Electricity, gas & internet',
      paymentMethod: 'UPI',
      createdAt: `${clampedDate(m1, 5)}T11:00:00.000Z`,
    },
    {
      id: 'seed_m1_4',
      type: 'expense',
      amount: 2900,
      categoryId: 'cat_transport',
      date: clampedDate(m1, 16),
      note: 'Commute & airport cab',
      paymentMethod: 'Card',
      createdAt: `${clampedDate(m1, 16)}T18:00:00.000Z`,
    },
    {
      id: 'seed_m1_5',
      type: 'expense',
      amount: 4100,
      categoryId: 'cat_shopping',
      date: clampedDate(m1, 21),
      note: 'Desk lamp & home organizers',
      paymentMethod: 'Card',
      createdAt: `${clampedDate(m1, 21)}T16:30:00.000Z`,
    },
    {
      id: 'seed_m1_6',
      type: 'expense',
      amount: 1650,
      categoryId: 'cat_entertainment',
      date: clampedDate(m1, 24),
      note: 'Concert tickets & streaming',
      paymentMethod: 'Card',
      createdAt: `${clampedDate(m1, 24)}T20:00:00.000Z`,
    },

    // 2 months ago (m2)
    {
      id: 'seed_m2_inc',
      type: 'income',
      amount: 85000,
      categoryId: 'inc_salary',
      date: clampedDate(m2, 1),
      note: 'Monthly salary credit',
      paymentMethod: 'Other',
      createdAt: `${clampedDate(m2, 1)}T09:00:00.000Z`,
    },
    {
      id: 'seed_m2_1',
      type: 'expense',
      amount: 22000,
      categoryId: 'cat_rent',
      date: clampedDate(m2, 1),
      note: 'Apartment Rent',
      paymentMethod: 'UPI',
      createdAt: `${clampedDate(m2, 1)}T08:00:00.000Z`,
    },
    {
      id: 'seed_m2_2',
      type: 'expense',
      amount: 8100,
      categoryId: 'cat_food',
      date: clampedDate(m2, 14),
      note: 'Groceries & family dinner',
      paymentMethod: 'UPI',
      createdAt: `${clampedDate(m2, 14)}T19:00:00.000Z`,
    },
    {
      id: 'seed_m2_3',
      type: 'expense',
      amount: 3900,
      categoryId: 'cat_bills',
      date: clampedDate(m2, 6),
      note: 'Power & broadband',
      paymentMethod: 'UPI',
      createdAt: `${clampedDate(m2, 6)}T10:00:00.000Z`,
    },
    {
      id: 'seed_m2_4',
      type: 'expense',
      amount: 6200,
      categoryId: 'cat_shopping',
      date: clampedDate(m2, 19),
      note: 'Festive gifts & apparel',
      paymentMethod: 'Card',
      createdAt: `${clampedDate(m2, 19)}T17:00:00.000Z`,
    },
    {
      id: 'seed_m2_5',
      type: 'expense',
      amount: 2400,
      categoryId: 'cat_health',
      date: clampedDate(m2, 22),
      note: 'Dental checkup',
      paymentMethod: 'Card',
      createdAt: `${clampedDate(m2, 22)}T11:30:00.000Z`,
    },

    // 3 months ago (m3)
    {
      id: 'seed_m3_inc',
      type: 'income',
      amount: 92000,
      categoryId: 'inc_salary',
      date: clampedDate(m3, 1),
      note: 'Monthly salary + bonus',
      paymentMethod: 'Other',
      createdAt: `${clampedDate(m3, 1)}T09:00:00.000Z`,
    },
    {
      id: 'seed_m3_1',
      type: 'expense',
      amount: 22000,
      categoryId: 'cat_rent',
      date: clampedDate(m3, 1),
      note: 'Apartment Rent',
      paymentMethod: 'UPI',
      createdAt: `${clampedDate(m3, 1)}T08:00:00.000Z`,
    },
    {
      id: 'seed_m3_2',
      type: 'expense',
      amount: 6900,
      categoryId: 'cat_food',
      date: clampedDate(m3, 11),
      note: 'Monthly groceries',
      paymentMethod: 'UPI',
      createdAt: `${clampedDate(m3, 11)}T18:00:00.000Z`,
    },
    {
      id: 'seed_m3_3',
      type: 'expense',
      amount: 3100,
      categoryId: 'cat_transport',
      date: clampedDate(m3, 18),
      note: 'Train tickets & local cabs',
      paymentMethod: 'Card',
      createdAt: `${clampedDate(m3, 18)}T15:00:00.000Z`,
    },
    {
      id: 'seed_m3_4',
      type: 'expense',
      amount: 3400,
      categoryId: 'cat_bills',
      date: clampedDate(m3, 7),
      note: 'Utilities & mobile postpaid',
      paymentMethod: 'UPI',
      createdAt: `${clampedDate(m3, 7)}T10:30:00.000Z`,
    },

    // 4 months ago (m4)
    {
      id: 'seed_m4_inc',
      type: 'income',
      amount: 85000,
      categoryId: 'inc_salary',
      date: clampedDate(m4, 1),
      note: 'Monthly salary credit',
      paymentMethod: 'Other',
      createdAt: `${clampedDate(m4, 1)}T09:00:00.000Z`,
    },
    {
      id: 'seed_m4_1',
      type: 'expense',
      amount: 22000,
      categoryId: 'cat_rent',
      date: clampedDate(m4, 1),
      note: 'Apartment Rent',
      paymentMethod: 'UPI',
      createdAt: `${clampedDate(m4, 1)}T08:00:00.000Z`,
    },
    {
      id: 'seed_m4_2',
      type: 'expense',
      amount: 7200,
      categoryId: 'cat_food',
      date: clampedDate(m4, 15),
      note: 'Groceries & weekend brunch',
      paymentMethod: 'UPI',
      createdAt: `${clampedDate(m4, 15)}T13:00:00.000Z`,
    },
    {
      id: 'seed_m4_3',
      type: 'expense',
      amount: 8500,
      categoryId: 'cat_education',
      date: clampedDate(m4, 19),
      note: 'Cloud certification exam fee',
      paymentMethod: 'Card',
      createdAt: `${clampedDate(m4, 19)}T16:00:00.000Z`,
    },
    {
      id: 'seed_m4_4',
      type: 'expense',
      amount: 3350,
      categoryId: 'cat_bills',
      date: clampedDate(m4, 5),
      note: 'Utilities & internet',
      paymentMethod: 'UPI',
      createdAt: `${clampedDate(m4, 5)}T09:30:00.000Z`,
    },

    // 5 months ago (m5)
    {
      id: 'seed_m5_inc',
      type: 'income',
      amount: 85000,
      categoryId: 'inc_salary',
      date: clampedDate(m5, 1),
      note: 'Monthly salary credit',
      paymentMethod: 'Other',
      createdAt: `${clampedDate(m5, 1)}T09:00:00.000Z`,
    },
    {
      id: 'seed_m5_1',
      type: 'expense',
      amount: 22000,
      categoryId: 'cat_rent',
      date: clampedDate(m5, 1),
      note: 'Apartment Rent',
      paymentMethod: 'UPI',
      createdAt: `${clampedDate(m5, 1)}T08:00:00.000Z`,
    },
    {
      id: 'seed_m5_2',
      type: 'expense',
      amount: 6800,
      categoryId: 'cat_food',
      date: clampedDate(m5, 10),
      note: 'Supermarket & dining',
      paymentMethod: 'UPI',
      createdAt: `${clampedDate(m5, 10)}T17:00:00.000Z`,
    },
    {
      id: 'seed_m5_3',
      type: 'expense',
      amount: 4600,
      categoryId: 'cat_shopping',
      date: clampedDate(m5, 20),
      note: 'Kitchen cookware & headphones',
      paymentMethod: 'Card',
      createdAt: `${clampedDate(m5, 20)}T14:00:00.000Z`,
    },
    {
      id: 'seed_m5_4',
      type: 'expense',
      amount: 3000,
      categoryId: 'cat_bills',
      date: clampedDate(m5, 6),
      note: 'Electricity & broadband',
      paymentMethod: 'UPI',
      createdAt: `${clampedDate(m5, 6)}T11:00:00.000Z`,
    },
  ];

  const recurringRules: RecurringRule[] = [
    {
      id: 'rule_rent',
      title: 'Apartment Rent',
      amount: 22000,
      categoryId: 'cat_rent',
      paymentMethod: 'UPI',
      frequency: 'monthly',
      startDate: clampedDate(currentMonth, 1),
      lastGeneratedDate: clampedDate(currentMonth, 1),
      active: true,
    },
    {
      id: 'rule_gym',
      title: 'Weekly Produce Box',
      amount: 850,
      categoryId: 'cat_food',
      paymentMethod: 'UPI',
      frequency: 'weekly',
      startDate: clampedDate(currentMonth, Math.min(28, currentDay + 2)),
      lastGeneratedDate: null,
      active: true,
    },
  ];

  // Current month total spent = 22000 + 3450 + 4200 + 1850 + 5400 + 2650 + 1400 + 1950 + 1200 + 1800 = 45,900
  // Overall budget = 55,000 => 83% (Amber warning!)
  // Food spent = 8,800 vs budget 10,000 => 88% (Amber warning!)
  // Shopping spent = 5,400 vs budget 5,000 => 108% (Red exceeded!)
  // Transport spent = 1,850 vs budget 3,500 => 53% (Green normal!)
  return {
    transactions,
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    budgets: {
      overallMonthly: 55000,
      byCategory: {
        cat_food: 10000,
        cat_shopping: 5000,
        cat_transport: 3500,
        cat_bills: 4500,
        cat_entertainment: 2500,
      },
    },
    recurringRules,
    currency: 'INR',
    theme: 'light',
    seeded: true,
  };
}
