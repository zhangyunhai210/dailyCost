import { create } from 'zustand';
import type { ExchangeRate } from '@/domain/currency';
import { loadExchangeRates, saveExchangeRate } from '@/db';
import { useExpenseStore } from './useExpenseStore';

interface CurrencyState {
  defaultCurrency: string;
  rates: ExchangeRate[];
  ratesMap: Record<string, number>; // key = `${base}_${target}`
  isLoaded: boolean;

  loadRates: () => Promise<void>;
  setDefaultCurrency: (currency: string) => void;
  updateRate: (rate: ExchangeRate) => Promise<void>;
  getRate: (from: string, to: string) => number | null;
  convert: (amount: number, from: string, to?: string) => number;
}

function buildRatesMap(rates: ExchangeRate[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const r of rates) {
    map[`${r.base}_${r.target}`] = r.rate;
  }
  return map;
}

export const useCurrencyStore = create<CurrencyState>((set, get) => ({
  defaultCurrency: 'CNY',
  rates: [],
  ratesMap: {},
  isLoaded: false,

  loadRates: async () => {
    const rates = await loadExchangeRates();
    const ratesMap = buildRatesMap(rates);
    set({ rates, ratesMap, isLoaded: true });
    // 同步到 expense store
    useExpenseStore.getState().setExchangeRates(ratesMap, get().defaultCurrency);
  },

  setDefaultCurrency: (currency) => {
    set({ defaultCurrency: currency });
    useExpenseStore.getState().setExchangeRates(get().ratesMap, currency);
  },

  updateRate: async (rate) => {
    await saveExchangeRate(rate);
    const rates = [...get().rates.filter(r => !(r.base === rate.base && r.target === rate.target)), rate];
    const ratesMap = buildRatesMap(rates);
    set({ rates, ratesMap });
    useExpenseStore.getState().setExchangeRates(ratesMap, get().defaultCurrency);
  },

  getRate: (from, to) => {
    if (from === to) return 1;
    return get().ratesMap[`${from}_${to}`] ?? null;
  },

  convert: (amount, from, to) => {
    const target = to ?? get().defaultCurrency;
    if (from === target) return amount;
    const rate = get().getRate(from, target);
    return rate ? amount * rate : amount;
  },
}));
