import type { BillingCycle } from '@/domain/expense';

export const DAYS_PER_YEAR = 365.25;
export const DAYS_PER_MONTH = DAYS_PER_YEAR / 12; // ≈30.44

export function subscriptionDailyCost(amount: number, cycle: BillingCycle): number {
  switch (cycle) {
    case 'weekly':  return amount / 7;
    case 'monthly': return amount / DAYS_PER_MONTH;
    case 'yearly':  return amount / DAYS_PER_YEAR;
  }
}

export function assetDailyCost(
  totalAmount: number,
  usageYears: number,
  residualValue = 0,
): number {
  if (usageYears <= 0) return 0;
  return (totalAmount - residualValue) / (usageYears * DAYS_PER_YEAR);
}

/** 将某货币金额按汇率换算为目标货币 */
export function convertCurrency(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  rates: Record<string, number>, // key = `${base}_${target}`, value = rate
): number {
  if (fromCurrency === toCurrency) return amount;
  const key = `${fromCurrency}_${toCurrency}`;
  const rate = rates[key];
  if (!rate) return amount; // 无汇率时原样返回
  return amount * rate;
}

/** 汇总所有每日成本（已换算为同一货币） */
export function sumDailyCosts(costs: number[]): number {
  return costs.reduce((acc, c) => acc + c, 0);
}

/** 月度成本估算 */
export function dailyToMonthly(daily: number): number {
  return daily * DAYS_PER_MONTH;
}

/** 年度成本估算 */
export function dailyToYearly(daily: number): number {
  return daily * DAYS_PER_YEAR;
}
