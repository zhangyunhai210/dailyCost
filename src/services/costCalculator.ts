import type { SubscriptionExpense, AssetExpense, DailyCostSnapshot } from '@/domain/expense';
import { subscriptionDailyCost, assetDailyCost, convertCurrency } from '@/utils/costMath';

export interface CategoryCostBreakdown {
  categoryId: string;
  dailyCost: number;
  percentage: number;
}

export function computeAllSnapshots(
  subscriptions: SubscriptionExpense[],
  assets: AssetExpense[],
  defaultCurrency: string,
  ratesMap: Record<string, number>,
): DailyCostSnapshot[] {
  const snapshots: DailyCostSnapshot[] = [];

  for (const sub of subscriptions) {
    if (!sub.isActive) continue;
    const costInOriginal = subscriptionDailyCost(sub.amount, sub.billingCycle);
    const dailyCost = convertCurrency(costInOriginal, sub.currency, defaultCurrency, ratesMap);
    snapshots.push({ expenseId: sub.id, dailyCost, costInOriginalCurrency: costInOriginal, originalCurrency: sub.currency });
  }

  for (const asset of assets) {
    if (!asset.isActive) continue;
    const costInOriginal = assetDailyCost(asset.totalAmount, asset.usageYears, asset.residualValue);
    const dailyCost = convertCurrency(costInOriginal, asset.currency, defaultCurrency, ratesMap);
    snapshots.push({ expenseId: asset.id, dailyCost, costInOriginalCurrency: costInOriginal, originalCurrency: asset.currency });
  }

  return snapshots;
}

export function computeCategoryBreakdown(
  snapshots: DailyCostSnapshot[],
  subscriptions: SubscriptionExpense[],
  assets: AssetExpense[],
): CategoryCostBreakdown[] {
  const costByCategory: Record<string, number> = {};

  for (const snap of snapshots) {
    const sub = subscriptions.find(s => s.id === snap.expenseId);
    const asset = assets.find(a => a.id === snap.expenseId);
    const categoryId = sub?.categoryId ?? asset?.categoryId ?? 'cat_other';
    costByCategory[categoryId] = (costByCategory[categoryId] ?? 0) + snap.dailyCost;
  }

  const total = Object.values(costByCategory).reduce((s, v) => s + v, 0);

  return Object.entries(costByCategory)
    .map(([categoryId, dailyCost]) => ({
      categoryId,
      dailyCost,
      percentage: total > 0 ? dailyCost / total : 0,
    }))
    .sort((a, b) => b.dailyCost - a.dailyCost);
}

export function computeDailyCostByCategory(
  snapshots: DailyCostSnapshot[],
  subscriptions: SubscriptionExpense[],
  assets: AssetExpense[],
): Record<string, number> {
  const result: Record<string, number> = {};
  for (const snap of snapshots) {
    const sub = subscriptions.find(s => s.id === snap.expenseId);
    const asset = assets.find(a => a.id === snap.expenseId);
    const categoryId = sub?.categoryId ?? asset?.categoryId ?? 'cat_other';
    result[categoryId] = (result[categoryId] ?? 0) + snap.dailyCost;
  }
  return result;
}
