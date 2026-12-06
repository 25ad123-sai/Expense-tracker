import type { RecurringRule, Transaction } from '../types';
import { addDaysIso, addMonthsIso } from './format';

export interface RecurringProcessResult {
  newTransactions: Transaction[];
  updatedRules: RecurringRule[];
}

export function getNextDueDate(rule: RecurringRule): string {
  if (!rule.lastGeneratedDate) {
    return rule.startDate;
  }
  return rule.frequency === 'weekly'
    ? addDaysIso(rule.lastGeneratedDate, 7)
    : addMonthsIso(rule.lastGeneratedDate, 1);
}

/**
 * Purely generates due recurring expense transactions up to `todayIso` without duplicating
 * occurrences that already exist for the same recurringId + date.
 */
export function processRecurringExpenses(
  rules: RecurringRule[],
  existingTransactions: Transaction[],
  todayIso: string
): RecurringProcessResult {
  const existingKeys = new Set(
    existingTransactions
      .filter((tx) => tx.recurringId)
      .map((tx) => `${tx.recurringId}::${tx.date}`)
  );

  const newTransactions: Transaction[] = [];
  const updatedRules: RecurringRule[] = rules.map((rule) => {
    if (!rule.active) {
      return rule;
    }

    let nextDate = getNextDueDate(rule);
    let lastGenerated = rule.lastGeneratedDate;
    let guard = 0;

    while (nextDate <= todayIso && guard < 60) {
      guard += 1;
      const key = `${rule.id}::${nextDate}`;
      if (!existingKeys.has(key)) {
        existingKeys.add(key);
        newTransactions.push({
          id: `rec_${rule.id}_${nextDate}`,
          type: 'expense',
          amount: rule.amount,
          categoryId: rule.categoryId,
          date: nextDate,
          note: `${rule.title} (Recurring)`,
          paymentMethod: rule.paymentMethod,
          recurringId: rule.id,
          createdAt: `${nextDate}T08:00:00.000Z`,
        });
      }
      lastGenerated = nextDate;
      nextDate =
        rule.frequency === 'weekly'
          ? addDaysIso(lastGenerated, 7)
          : addMonthsIso(lastGenerated, 1);
    }

    if (lastGenerated === rule.lastGeneratedDate) {
      return rule;
    }
    return {
      ...rule,
      lastGeneratedDate: lastGenerated,
    };
  });

  return { newTransactions, updatedRules };
}
