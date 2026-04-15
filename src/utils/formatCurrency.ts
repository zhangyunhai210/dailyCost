const CURRENCY_SYMBOLS: Record<string, string> = {
  CNY: '¥',
  USD: '$',
  EUR: '€',
  JPY: '¥',
  GBP: '£',
  HKD: 'HK$',
};

/** 格式化货币金额，保留两位小数 */
export function formatCurrency(
  amount: number,
  currency = 'CNY',
  locale = 'zh-CN',
): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    const symbol = CURRENCY_SYMBOLS[currency] ?? currency;
    return `${symbol}${amount.toFixed(2)}`;
  }
}

/** 格式化每日成本（精简显示） */
export function formatDailyCost(amount: number, currency = 'CNY'): string {
  const symbol = CURRENCY_SYMBOLS[currency] ?? currency;
  if (amount < 0.01) return `${symbol}0.00/天`;
  if (amount < 10) return `${symbol}${amount.toFixed(2)}/天`;
  return `${symbol}${amount.toFixed(1)}/天`;
}

/** 货币符号 */
export function getCurrencySymbol(currency: string): string {
  return CURRENCY_SYMBOLS[currency] ?? currency;
}

/** 紧凑数字格式（1000 → 1K, 10000 → 1万） */
export function formatCompact(amount: number, currency = 'CNY'): string {
  const symbol = getCurrencySymbol(currency);
  if (amount >= 10000) return `${symbol}${(amount / 10000).toFixed(1)}万`;
  if (amount >= 1000) return `${symbol}${(amount / 1000).toFixed(1)}K`;
  return `${symbol}${amount.toFixed(0)}`;
}
