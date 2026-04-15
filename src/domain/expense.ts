export type ExpenseId = string;
export type CategoryId = string;

export type BillingCycle = 'weekly' | 'monthly' | 'yearly';
export type ExpenseType = 'subscription' | 'asset';

export interface SubscriptionExpense {
  id: ExpenseId;
  type: 'subscription';
  name: string;
  categoryId: CategoryId;
  amount: number;
  currency: string;
  billingCycle: BillingCycle;
  startDate: number;
  nextRenewalDate: number;
  isActive: boolean;
  tags: string[];
  notes: string;
  createdAt: number;
  updatedAt: number;
  replacedBy?: ExpenseId;
  savedAmount?: number;
}

export interface AssetExpense {
  id: ExpenseId;
  type: 'asset';
  name: string;
  categoryId: CategoryId;
  totalAmount: number;
  currency: string;
  purchaseDate: number;
  usageYears: number;
  depreciationMethod: 'straight_line';
  residualValue: number;
  isActive: boolean;
  tags: string[];
  notes: string;
  createdAt: number;
  updatedAt: number;
}

export type Expense = SubscriptionExpense | AssetExpense;

export interface DailyCostSnapshot {
  expenseId: ExpenseId;
  dailyCost: number;
  costInOriginalCurrency: number;
  originalCurrency: string;
}
