import type { ExchangeRate } from '@/domain/currency';
import { useCurrencyStore } from '@/store/useCurrencyStore';

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24小时

// 使用 ExchangeRate-API 免费接口（无需 key，有速率限制）
const BASE_URL = 'https://open.er-api.com/v6/latest';

export async function fetchExchangeRates(baseCurrency: string): Promise<ExchangeRate[]> {
  const response = await fetch(`${BASE_URL}/${baseCurrency}`);
  if (!response.ok) throw new Error(`汇率获取失败: ${response.status}`);

  const data = await response.json() as { rates: Record<string, number>; time_last_update_unix: number };
  const fetchedAt = Date.now();

  return Object.entries(data.rates).map(([target, rate]) => ({
    base: baseCurrency,
    target,
    rate,
    fetchedAt,
  }));
}

export async function refreshExchangeRates(baseCurrency = 'CNY'): Promise<void> {
  const store = useCurrencyStore.getState();
  const existing = store.rates.filter(r => r.base === baseCurrency);

  // 检查缓存是否有效
  if (existing.length > 0) {
    const latestFetch = Math.max(...existing.map(r => r.fetchedAt));
    if (Date.now() - latestFetch < CACHE_TTL_MS) return;
  }

  try {
    const rates = await fetchExchangeRates(baseCurrency);
    for (const rate of rates) {
      await store.updateRate(rate);
    }
  } catch {
    // 汇率获取失败时使用缓存，不抛出错误
  }
}
