import type { CategoryId } from './expense';

export type BudgetPeriod = 'monthly' | 'yearly';

export interface Budget {
  id: string;
  categoryId: CategoryId | null;
  amount: number;
  currency: string;
  period: BudgetPeriod;
  alertThreshold: number;
  isEnabled: boolean;
  createdAt: number;
}

export interface BudgetStatus {
  budgetId: string;
  categoryId: CategoryId | null;
  period: BudgetPeriod;
  budgetAmount: number;
  spent: number;
  remaining: number;
  percentage: number;
  isExceeded: boolean;
  isNearLimit: boolean;
}
