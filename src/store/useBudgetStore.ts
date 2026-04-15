import { create } from 'zustand';
import type { Budget, BudgetStatus } from '@/domain/budget';
import { loadAllBudgets, saveBudget, deleteBudget } from '@/db';
import { dailyToMonthly, dailyToYearly } from '@/utils/costMath';

interface BudgetState {
  budgets: Budget[];
  isLoaded: boolean;
  loadAll: () => Promise<void>;
  addBudget: (budget: Budget) => Promise<void>;
  updateBudget: (budget: Budget) => Promise<void>;
  removeBudget: (id: string) => Promise<void>;
  /** 计算预算状态（需要传入各分类每日成本） */
  computeStatuses: (dailyCostByCategory: Record<string, number>) => BudgetStatus[];
}

export const useBudgetStore = create<BudgetState>((set, get) => ({
  budgets: [],
  isLoaded: false,

  loadAll: async () => {
    const budgets = await loadAllBudgets();
    set({ budgets, isLoaded: true });
  },

  addBudget: async (budget) => {
    await saveBudget(budget);
    set({ budgets: [...get().budgets, budget] });
  },

  updateBudget: async (budget) => {
    await saveBudget(budget);
    set({ budgets: get().budgets.map(b => b.id === budget.id ? budget : b) });
  },

  removeBudget: async (id) => {
    await deleteBudget(id);
    set({ budgets: get().budgets.filter(b => b.id !== id) });
  },

  computeStatuses: (dailyCostByCategory) => {
    return get().budgets
      .filter(b => b.isEnabled)
      .map(b => {
        // 全局预算（categoryId 为 null）汇总所有分类
        const dailySpent = b.categoryId
          ? (dailyCostByCategory[b.categoryId] ?? 0)
          : Object.values(dailyCostByCategory).reduce((s, v) => s + v, 0);

        const spent = b.period === 'monthly'
          ? dailyToMonthly(dailySpent)
          : dailyToYearly(dailySpent);

        const percentage = b.amount > 0 ? spent / b.amount : 0;

        return {
          budgetId: b.id,
          categoryId: b.categoryId,
          period: b.period,
          budgetAmount: b.amount,
          spent,
          remaining: b.amount - spent,
          percentage,
          isExceeded: percentage > 1,
          isNearLimit: percentage >= b.alertThreshold && percentage <= 1,
        } satisfies BudgetStatus;
      });
  },
}));
