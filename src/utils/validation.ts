import type { Category, PaymentMethod, RecurringFrequency, TransactionType } from '../types';

export interface TransactionValidationInput {
  amount: string;
  categoryId: string;
  date: string;
  paymentMethod: PaymentMethod;
  type: TransactionType;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  parsedAmount?: number;
}

const VALID_METHODS: PaymentMethod[] = ['Cash', 'Card', 'UPI', 'Other'];
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateTransactionInput(input: TransactionValidationInput): ValidationResult {
  const errors: Record<string, string> = {};
  const trimmedAmount = input.amount.trim();

  let parsedAmount: number | undefined;
  if (!trimmedAmount) {
    errors.amount = 'Enter an amount greater than 0.';
  } else {
    const num = Number(trimmedAmount);
    if (!Number.isFinite(num)) {
      errors.amount = 'Enter a valid numeric amount.';
    } else if (num <= 0) {
      errors.amount = 'Amount must be greater than 0.';
    } else if (num > 1000000000) {
      errors.amount = 'Amount is too large.';
    } else {
      parsedAmount = Math.round(num * 100) / 100;
    }
  }

  if (!input.categoryId || !input.categoryId.trim()) {
    errors.categoryId = 'Select a category.';
  }

  if (!input.date || !ISO_DATE_RE.test(input.date)) {
    errors.date = 'Choose a valid date.';
  }

  if (!VALID_METHODS.includes(input.paymentMethod)) {
    errors.paymentMethod = 'Select a valid payment method.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    parsedAmount,
  };
}

export function validateBudgetAmount(raw: string): { valid: boolean; error?: string; value?: number } {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { valid: true, value: 0 };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) {
    return { valid: false, error: 'Budget must be 0 or a positive amount.' };
  }
  if (num > 1000000000) {
    return { valid: false, error: 'Budget amount is too large.' };
  }
  return { valid: true, value: Math.round(num * 100) / 100 };
}

export function validateCategoryInput(
  name: string,
  color: string,
  existing: Category[],
  type: TransactionType
): { valid: boolean; error?: string } {
  const trimmed = name.trim();
  if (!trimmed) {
    return { valid: false, error: 'Category name is required.' };
  }
  if (trimmed.length > 28) {
    return { valid: false, error: 'Category name must be 28 characters or fewer.' };
  }
  const duplicate = existing.some(
    (cat) => cat.type === type && cat.name.trim().toLowerCase() === trimmed.toLowerCase()
  );
  if (duplicate) {
    return { valid: false, error: `"${trimmed}" already exists.` };
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) {
    return { valid: false, error: 'Pick a valid hex color.' };
  }
  return { valid: true };
}

export function validateRecurringInput(input: {
  title: string;
  amount: string;
  categoryId: string;
  frequency: RecurringFrequency;
  startDate: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.title.trim()) {
    errors.title = 'Enter a name for this recurring expense.';
  }
  const trimmedAmount = input.amount.trim();
  let parsedAmount: number | undefined;
  if (!trimmedAmount) {
    errors.amount = 'Enter an amount greater than 0.';
  } else {
    const num = Number(trimmedAmount);
    if (!Number.isFinite(num) || num <= 0) {
      errors.amount = 'Amount must be greater than 0.';
    } else {
      parsedAmount = Math.round(num * 100) / 100;
    }
  }
  if (!input.categoryId) {
    errors.categoryId = 'Select a category.';
  }
  if (!ISO_DATE_RE.test(input.startDate)) {
    errors.startDate = 'Choose a valid start date.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
    parsedAmount,
  };
}
