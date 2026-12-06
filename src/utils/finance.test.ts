import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCurrency, getLastNMonths, getPreviousMonthKey } from './format';
import {
  calculateBudgetProgress,
  calculateCategoryBreakdown,
  calculateDailySpending,
  calculateLast6MonthsSpending,
  calculateMonthlySummary,
  filterTransactions,
  generateSpendingInsight,
} from './analytics';
import { validateBudgetAmount, validateCategoryInput, validateTransactionInput } from './validation';
import { processRecurringExpenses } from './recurring';
import { exportTransactionsToCsv, parseTransactionsFromCsv } from './csv';
import { createSeedState, DEFAULT_CATEGORIES } from './seedData';
import type { RecurringRule, Transaction } from '../types';

test('currency formatting handles INR Indian grouping and USD correctly', () => {
  assert.equal(formatCurrency(124500, 'INR'), '₹1,24,500');
  assert.equal(formatCurrency(-450, 'INR'), '−₹450');
  assert.equal(formatCurrency(1234.5, 'USD'), '$1,234.50');
  assert.equal(formatCurrency(5000, 'JPY'), '¥5,000');
});

test('date helpers compute previous and last 6 months accurately across year boundaries', () => {
  assert.equal(getPreviousMonthKey('2026-01'), '2025-12');
  assert.deepEqual(getLastNMonths('2026-02', 6), [
    '2025-09',
    '2025-10',
    '2025-11',
    '2025-12',
    '2026-01',
    '2026-02',
  ]);
});

test('monthly summary calculates spent, income, balance, and average daily spend', () => {
  const txs: Transaction[] = [
    {
      id: '1',
      type: 'income',
      amount: 50000,
      categoryId: 'inc_salary',
      date: '2026-12-01',
      note: 'Salary',
      paymentMethod: 'Other',
      createdAt: '2026-12-01T08:00:00Z',
    },
    {
      id: '2',
      type: 'expense',
      amount: 6000,
      categoryId: 'cat_food',
      date: '2026-12-02',
      note: 'Groceries',
      paymentMethod: 'UPI',
      createdAt: '2026-12-02T10:00:00Z',
    },
    {
      id: '3',
      type: 'expense',
      amount: 6000,
      categoryId: 'cat_rent',
      date: '2026-12-04',
      note: 'Rent share',
      paymentMethod: 'Card',
      createdAt: '2026-12-04T10:00:00Z',
    },
  ];
  const summary = calculateMonthlySummary(txs, '2026-12', '2026-12-06');
  assert.equal(summary.totalIncome, 50000);
  assert.equal(summary.totalSpent, 12000);
  assert.equal(summary.balance, 38000);
  assert.equal(summary.daysCounted, 6);
  assert.equal(summary.averageDailySpend, 2000);
});

test('budget progress switches to warning at 80% and exceeded at 100%', () => {
  assert.equal(calculateBudgetProgress(799, 1000).status, 'normal');
  assert.equal(calculateBudgetProgress(800, 1000).status, 'warning');
  assert.equal(calculateBudgetProgress(999, 1000).status, 'warning');
  assert.equal(calculateBudgetProgress(1000, 1000).status, 'exceeded');
  assert.equal(calculateBudgetProgress(1250, 1000).status, 'exceeded');
  assert.equal(calculateBudgetProgress(1250, 1000).percent, 100);
  assert.equal(calculateBudgetProgress(1250, 1000).rawPercent, 125);
});

test('spending insight detects month-over-month category percentage change', () => {
  const seed = createSeedState('2026-12-06');
  const insight = generateSpendingInsight(seed.transactions, seed.categories, '2026-12');
  assert.match(insight, /Food/);
  assert.match(insight, /18% more/);
});

test('filtering supports search, category, payment method, date range, and newest-first order', () => {
  const seed = createSeedState('2026-12-06');
  const bySearch = filterTransactions(seed.transactions, {
    monthKey: '2026-12',
    search: 'coffee',
    categoryId: 'all',
    paymentMethod: 'all',
    type: 'all',
    startDate: '',
    endDate: '',
  });
  assert.equal(bySearch.length, 1);
  assert.equal(bySearch[0].categoryId, 'cat_food');

  const byMethod = filterTransactions(seed.transactions, {
    monthKey: '2026-12',
    search: '',
    categoryId: 'all',
    paymentMethod: 'Card',
    type: 'expense',
    startDate: '',
    endDate: '',
  });
  assert.ok(byMethod.length >= 3);
  for (let i = 1; i < byMethod.length; i++) {
    assert.ok(byMethod[i - 1].date >= byMethod[i].date);
  }
});

test('validation rejects empty, zero, and negative amounts and duplicate categories', () => {
  assert.equal(
    validateTransactionInput({
      amount: '',
      categoryId: 'cat_food',
      date: '2026-12-06',
      paymentMethod: 'UPI',
      type: 'expense',
    }).valid,
    false
  );
  assert.equal(
    validateTransactionInput({
      amount: '-50',
      categoryId: 'cat_food',
      date: '2026-12-06',
      paymentMethod: 'UPI',
      type: 'expense',
    }).valid,
    false
  );
  assert.equal(
    validateTransactionInput({
      amount: '0',
      categoryId: 'cat_food',
      date: '2026-12-06',
      paymentMethod: 'UPI',
      type: 'expense',
    }).valid,
    false
  );
  assert.equal(
    validateTransactionInput({
      amount: '450.5',
      categoryId: 'cat_food',
      date: '2026-12-06',
      paymentMethod: 'UPI',
      type: 'expense',
    }).valid,
    true
  );

  assert.equal(validateBudgetAmount('-100').valid, false);
  assert.equal(validateBudgetAmount('5000').valid, true);
  assert.equal(validateCategoryInput('Food', '#FF0000', DEFAULT_CATEGORIES, 'expense').valid, false);
  assert.equal(validateCategoryInput('Pets', '#10B981', DEFAULT_CATEGORIES, 'expense').valid, true);
});

test('recurring expense processor auto-adds due weekly/monthly occurrences without duplicates', () => {
  const rules: RecurringRule[] = [
    {
      id: 'r1',
      title: 'Gym',
      amount: 1000,
      categoryId: 'cat_health',
      paymentMethod: 'Card',
      frequency: 'weekly',
      startDate: '2026-11-20',
      lastGeneratedDate: null,
      active: true,
    },
  ];

  const firstRun = processRecurringExpenses(rules, [], '2026-12-06');
  // Due dates: Nov 20, Nov 27, Dec 04 => 3 transactions
  assert.equal(firstRun.newTransactions.length, 3);
  assert.equal(firstRun.updatedRules[0].lastGeneratedDate, '2026-12-04');

  // Re-running on same date produces zero duplicates
  const secondRun = processRecurringExpenses(
    firstRun.updatedRules,
    firstRun.newTransactions,
    '2026-12-06'
  );
  assert.equal(secondRun.newTransactions.length, 0);
});

test('CSV export and import round-trips quoted notes and skips malformed rows', () => {
  const txs: Transaction[] = [
    {
      id: 't1',
      type: 'expense',
      amount: 325.5,
      categoryId: 'cat_food',
      date: '2026-12-05',
      note: 'Lunch, "special" thali',
      paymentMethod: 'UPI',
      createdAt: '2026-12-05T12:00:00Z',
    },
  ];
  const csv = exportTransactionsToCsv(txs, DEFAULT_CATEGORIES);
  const imported = parseTransactionsFromCsv(csv + '\nbad-date,expense,-10,Food,Cash,Invalid', DEFAULT_CATEGORIES);
  assert.equal(imported.transactions.length, 1);
  assert.equal(imported.transactions[0].amount, 325.5);
  assert.equal(imported.transactions[0].note, 'Lunch, "special" thali');
  assert.equal(imported.transactions[0].categoryId, 'cat_food');
  assert.equal(imported.skipped, 1);
});

test('chart data builders return 6 months and full daily series', () => {
  const seed = createSeedState('2026-12-06');
  const sixMonths = calculateLast6MonthsSpending(seed.transactions, '2026-12');
  assert.equal(sixMonths.length, 6);
  assert.ok(sixMonths.every((m) => m.spent > 0));

  const daily = calculateDailySpending(seed.transactions, '2026-12');
  assert.equal(daily.length, 31);

  const breakdown = calculateCategoryBreakdown(seed.transactions, seed.categories, '2026-12');
  assert.ok(breakdown.length >= 6);
});
