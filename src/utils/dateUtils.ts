import type { BillingCycle } from '@/domain/expense';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** 根据账单周期计算下一次续费时间戳 */
export function calcNextRenewalDate(fromTimestamp: number, cycle: BillingCycle): number {
  const d = new Date(fromTimestamp);
  switch (cycle) {
    case 'weekly':
      return fromTimestamp + 7 * MS_PER_DAY;
    case 'monthly': {
      const next = new Date(d);
      next.setMonth(next.getMonth() + 1);
      return next.getTime();
    }
    case 'yearly': {
      const next = new Date(d);
      next.setFullYear(next.getFullYear() + 1);
      return next.getTime();
    }
  }
}

/** 距离某时间戳还有多少天（向上取整，负数表示已过期） */
export function daysUntilDate(targetTimestamp: number, nowTimestamp = Date.now()): number {
  return Math.ceil((targetTimestamp - nowTimestamp) / MS_PER_DAY);
}

/** 格式化为本地日期字符串 */
export function formatDate(timestamp: number, locale = 'zh-CN'): string {
  return new Date(timestamp).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/** 判断是否在 N 天内到期 */
export function isDueWithinDays(targetTimestamp: number, days: number, nowTimestamp = Date.now()): boolean {
  const remaining = daysUntilDate(targetTimestamp, nowTimestamp);
  return remaining >= 0 && remaining <= days;
}

/** 资产已使用天数 */
export function daysSincePurchase(purchaseTimestamp: number, nowTimestamp = Date.now()): number {
  return Math.floor((nowTimestamp - purchaseTimestamp) / MS_PER_DAY);
}

/** 资产剩余使用天数 */
export function assetRemainingDays(purchaseTimestamp: number, usageYears: number, nowTimestamp = Date.now()): number {
  const totalDays = usageYears * 365.25;
  const used = daysSincePurchase(purchaseTimestamp, nowTimestamp);
  return Math.max(0, Math.ceil(totalDays - used));
}
