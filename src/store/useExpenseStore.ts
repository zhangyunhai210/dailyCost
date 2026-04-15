import { create } from 'zustand';
import type { SubscriptionExpense, AssetExpense, DailyCostSnapshot } from '@/domain/expense';
import {
  loadAllSubscriptions, saveSubscription, deleteSubscription,
  loadAllAssets, saveAsset, deleteAsset,
} from '@/db';
import { subscriptionDailyCost, assetDailyCost, convertCurrency } from '@/utils/costMath';

interface ExpenseState {
  subscriptions: SubscriptionExpense[];
  assets: AssetExpense[];
  snapshots: DailyCostSnapshot[];
  defaultCurrency: string;
  exchangeRates: Record<string, number>;
  isLoaded: boolean;

  // 加载
  loadAll: () => Promise<void>;
  // 订阅 CRUD
  addSubscription: (sub: SubscriptionExpense) => Promise<void>;
  updateSubscription: (sub: SubscriptionExpense) => Promise<void>;
  removeSubscription: (id: string) => Promise<void>;
  // 资产 CRUD
  addAsset: (asset: AssetExpense) => Promise<void>;
  updateAsset: (asset: AssetExpense) => Promise<void>;
  removeAsset: (id: string) => Promise<void>;
  // 汇率更新（由 useCurrencyStore 调用）
  setExchangeRates: (rates: Record<string, number>, currency: string) => void;
  // 计算快照
  recomputeSnapshots: () => void;
  // 总每日成本
  totalDailyCost: () => number;
}

function computeSnapshots(
  subs: SubscriptionExpense[],
  assets: AssetExpense[],
  defaultCurrency: string,
  rates: Record<string, number>,
): DailyCostSnapshot[] {
  const snapshots: DailyCostSnapshot[] = [];

  for (const sub of subs) {
    if (!sub.isActive) continue;
    const costInOriginal = subscriptionDailyCost(sub.amount, sub.billingCycle);
    const dailyCost = convertCurrency(costInOriginal, sub.currency, defaultCurrency, rates);
    snapshots.push({
      expenseId: sub.id,
      dailyCost,
      costInOriginalCurrency: costInOriginal,
      originalCurrency: sub.currency,
    });
  }

  for (const asset of assets) {
    if (!asset.isActive) continue;
    const costInOriginal = assetDailyCost(asset.totalAmount, asset.usageYears, asset.residualValue);
    const dailyCost = convertCurrency(costInOriginal, asset.currency, defaultCurrency, rates);
    snapshots.push({
      expenseId: asset.id,
      dailyCost,
      costInOriginalCurrency: costInOriginal,
      originalCurrency: asset.currency,
    });
  }

  return snapshots;
}

export const useExpenseStore = create<ExpenseState>((set, get) => ({
  subscriptions: [],
  assets: [],
  snapshots: [],
  defaultCurrency: 'CNY',
  exchangeRates: {},
  isLoaded: false,

  loadAll: async () => {
    const [subs, assets] = await Promise.all([loadAllSubscriptions(), loadAllAssets()]);
    const { defaultCurrency, exchangeRates } = get();
    const snapshots = computeSnapshots(subs, assets, defaultCurrency, exchangeRates);
    set({ subscriptions: subs, assets, snapshots, isLoaded: true });
  },

  addSubscription: async (sub) => {
    await saveSubscription(sub);
    const subs = [...get().subscriptions, sub];
    set({ subscriptions: subs });
    get().recomputeSnapshots();
  },

  updateSubscription: async (sub) => {
    await saveSubscription(sub);
    const subs = get().subscriptions.map(s => s.id === sub.id ? sub : s);
    set({ subscriptions: subs });
    get().recomputeSnapshots();
  },

  removeSubscription: async (id) => {
    await deleteSubscription(id);
    const subs = get().subscriptions.filter(s => s.id !== id);
    set({ subscriptions: subs });
    get().recomputeSnapshots();
  },

  addAsset: async (asset) => {
    await saveAsset(asset);
    const assets = [...get().assets, asset];
    set({ assets });
    get().recomputeSnapshots();
  },

  updateAsset: async (asset) => {
    await saveAsset(asset);
    const assets = get().assets.map(a => a.id === asset.id ? asset : a);
    set({ assets });
    get().recomputeSnapshots();
  },

  removeAsset: async (id) => {
    await deleteAsset(id);
    const assets = get().assets.filter(a => a.id !== id);
    set({ assets });
    get().recomputeSnapshots();
  },

  setExchangeRates: (rates, currency) => {
    set({ exchangeRates: rates, defaultCurrency: currency });
    get().recomputeSnapshots();
  },

  recomputeSnapshots: () => {
    const { subscriptions, assets, defaultCurrency, exchangeRates } = get();
    const snapshots = computeSnapshots(subscriptions, assets, defaultCurrency, exchangeRates);
    set({ snapshots });
  },

  totalDailyCost: () => get().snapshots.reduce((sum, s) => sum + s.dailyCost, 0),
}));
