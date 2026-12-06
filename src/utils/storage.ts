import type { AppState } from '../types';
import { createSeedState, DEFAULT_CATEGORIES } from './seedData';

export const STORAGE_KEY = 'clearledger_state_v1';

export function loadAppState(todayIso: string): AppState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createSeedState(todayIso);
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createSeedState(todayIso);
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || typeof parsed !== 'object') {
      return createSeedState(todayIso);
    }

    const categories =
      Array.isArray(parsed.categories) && parsed.categories.length > 0
        ? parsed.categories
        : DEFAULT_CATEGORIES.map((c) => ({ ...c }));

    return {
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      categories,
      budgets: {
        overallMonthly:
          typeof parsed.budgets?.overallMonthly === 'number' ? parsed.budgets.overallMonthly : 0,
        byCategory:
          parsed.budgets?.byCategory && typeof parsed.budgets.byCategory === 'object'
            ? parsed.budgets.byCategory
            : {},
      },
      recurringRules: Array.isArray(parsed.recurringRules) ? parsed.recurringRules : [],
      currency: parsed.currency ?? 'INR',
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      seeded: Boolean(parsed.seeded),
    };
  } catch {
    return createSeedState(todayIso);
  }
}

export function saveAppState(state: AppState): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
