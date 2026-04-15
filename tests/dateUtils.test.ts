import { describe, it, expect } from 'vitest';
import {
  calcNextRenewalDate,
  daysUntilDate,
  isDueWithinDays,
  daysSincePurchase,
  assetRemainingDays,
} from '../src/utils/dateUtils';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

describe('calcNextRenewalDate', () => {
  it('weekly: +7天', () => {
    const base = new Date('2024-01-01').getTime();
    const next = calcNextRenewalDate(base, 'weekly');
    expect(next - base).toBe(7 * MS_PER_DAY);
  });

  it('monthly: 加一个月', () => {
    const base = new Date('2024-01-15').getTime();
    const next = calcNextRenewalDate(base, 'monthly');
    expect(new Date(next).getMonth()).toBe(1); // 2月
    expect(new Date(next).getDate()).toBe(15);
  });

  it('yearly: 加一年', () => {
    const base = new Date('2024-03-01').getTime();
    const next = calcNextRenewalDate(base, 'yearly');
    expect(new Date(next).getFullYear()).toBe(2025);
    expect(new Date(next).getMonth()).toBe(2);
    expect(new Date(next).getDate()).toBe(1);
  });
});

describe('daysUntilDate', () => {
  it('明天到期 → 1天', () => {
    const now = Date.now();
    const tomorrow = now + MS_PER_DAY;
    expect(daysUntilDate(tomorrow, now)).toBe(1);
  });

  it('今天到期 → 0天', () => {
    const now = Date.now();
    expect(daysUntilDate(now, now)).toBe(0);
  });

  it('昨天到期 → 负数', () => {
    const now = Date.now();
    const yesterday = now - MS_PER_DAY;
    expect(daysUntilDate(yesterday, now)).toBe(-1);
  });

  it('7天后 → 7', () => {
    const now = Date.now();
    expect(daysUntilDate(now + 7 * MS_PER_DAY, now)).toBe(7);
  });
});

describe('isDueWithinDays', () => {
  it('3天内到期 → true', () => {
    const now = Date.now();
    expect(isDueWithinDays(now + 3 * MS_PER_DAY, 7, now)).toBe(true);
  });

  it('10天后到期 → false (阈值7天)', () => {
    const now = Date.now();
    expect(isDueWithinDays(now + 10 * MS_PER_DAY, 7, now)).toBe(false);
  });

  it('已过期 → false', () => {
    const now = Date.now();
    expect(isDueWithinDays(now - MS_PER_DAY, 7, now)).toBe(false);
  });
});

describe('daysSincePurchase', () => {
  it('30天前购买 → 30', () => {
    const now = Date.now();
    expect(daysSincePurchase(now - 30 * MS_PER_DAY, now)).toBe(30);
  });
});

describe('assetRemainingDays', () => {
  it('1年资产购买后6个月 → ≈182天', () => {
    const now = Date.now();
    const purchase = now - 182 * MS_PER_DAY;
    const remaining = assetRemainingDays(purchase, 1, now);
    expect(remaining).toBeGreaterThan(180);
    expect(remaining).toBeLessThan(185);
  });

  it('已超过使用年限 → 0', () => {
    const now = Date.now();
    const purchase = now - 400 * MS_PER_DAY;
    expect(assetRemainingDays(purchase, 1, now)).toBe(0);
  });
});
