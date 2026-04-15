import { describe, it, expect } from 'vitest';
import {
  subscriptionDailyCost,
  assetDailyCost,
  convertCurrency,
  sumDailyCosts,
  dailyToMonthly,
  dailyToYearly,
  DAYS_PER_YEAR,
  DAYS_PER_MONTH,
} from '../src/utils/costMath';

describe('subscriptionDailyCost', () => {
  it('Netflix ¥68/月 → 每日 ≈ ¥2.23', () => {
    const daily = subscriptionDailyCost(68, 'monthly');
    expect(daily).toBeCloseTo(68 / DAYS_PER_MONTH, 4);
    expect(daily).toBeCloseTo(2.234, 2);
  });

  it('Spotify $11.99/月 → 每日 ≈ $0.394', () => {
    const daily = subscriptionDailyCost(11.99, 'monthly');
    expect(daily).toBeCloseTo(11.99 / DAYS_PER_MONTH, 4);
  });

  it('Notion ¥96/年 → 每日 ≈ ¥0.263', () => {
    const daily = subscriptionDailyCost(96, 'yearly');
    expect(daily).toBeCloseTo(96 / DAYS_PER_YEAR, 4);
    expect(daily).toBeCloseTo(0.263, 2);
  });

  it('周付 ¥70/周 → 每日 = ¥10', () => {
    expect(subscriptionDailyCost(70, 'weekly')).toBeCloseTo(10, 5);
  });
});

describe('assetDailyCost', () => {
  it('iPhone ¥8999/3年 → 每日 ≈ ¥8.22', () => {
    const daily = assetDailyCost(8999, 3, 0);
    expect(daily).toBeCloseTo(8999 / (3 * DAYS_PER_YEAR), 4);
    expect(daily).toBeCloseTo(8.22, 1);
  });

  it('MacBook ¥15999/4年/残值¥2000 → 每日 ≈ ¥9.57', () => {
    const daily = assetDailyCost(15999, 4, 2000);
    expect(daily).toBeCloseTo((15999 - 2000) / (4 * DAYS_PER_YEAR), 4);
    expect(daily).toBeCloseTo(9.57, 1);
  });

  it('使用年限为0时返回0', () => {
    expect(assetDailyCost(1000, 0)).toBe(0);
  });

  it('残值默认为0', () => {
    expect(assetDailyCost(1000, 1)).toBeCloseTo(1000 / DAYS_PER_YEAR, 4);
  });
});

describe('convertCurrency', () => {
  const rates = { 'USD_CNY': 7.2, 'CNY_USD': 1 / 7.2 };

  it('同货币直接返回', () => {
    expect(convertCurrency(100, 'CNY', 'CNY', rates)).toBe(100);
  });

  it('USD → CNY 换算', () => {
    expect(convertCurrency(10, 'USD', 'CNY', rates)).toBeCloseTo(72, 2);
  });

  it('无汇率时原样返回', () => {
    expect(convertCurrency(100, 'EUR', 'CNY', rates)).toBe(100);
  });
});

describe('sumDailyCosts', () => {
  it('空数组返回0', () => {
    expect(sumDailyCosts([])).toBe(0);
  });

  it('正确汇总', () => {
    expect(sumDailyCosts([2.23, 0.39, 8.22])).toBeCloseTo(10.84, 2);
  });
});

describe('dailyToMonthly / dailyToYearly', () => {
  it('每日 ¥10 → 月度 ≈ ¥304.4', () => {
    expect(dailyToMonthly(10)).toBeCloseTo(10 * DAYS_PER_MONTH, 2);
  });

  it('每日 ¥10 → 年度 = ¥3652.5', () => {
    expect(dailyToYearly(10)).toBeCloseTo(10 * DAYS_PER_YEAR, 2);
  });
});
