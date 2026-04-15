import { Platform } from 'react-native';

import type { SubscriptionExpense, AssetExpense } from '@/domain/expense';
import type { Category } from '@/domain/category';
import type { Budget } from '@/domain/budget';
import type { AiAnalysisReport } from '@/domain/aiAnalysis';
import type { ExchangeRate } from '@/domain/currency';

type StorageModule = {
  initLocalDatabase: () => Promise<void>;
  loadAllSubscriptions: () => Promise<SubscriptionExpense[]>;
  saveSubscription: (sub: SubscriptionExpense) => Promise<void>;
  deleteSubscription: (id: string) => Promise<void>;
  loadAllAssets: () => Promise<AssetExpense[]>;
  saveAsset: (asset: AssetExpense) => Promise<void>;
  deleteAsset: (id: string) => Promise<void>;
  loadAllCategories: () => Promise<Category[]>;
  saveCategory: (cat: Category) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  loadAllBudgets: () => Promise<Budget[]>;
  saveBudget: (budget: Budget) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  saveAiReport: (report: AiAnalysisReport) => Promise<void>;
  loadAiReports: () => Promise<AiAnalysisReport[]>;
  adoptSuggestion: (suggestionId: string) => Promise<void>;
  loadExchangeRates: () => Promise<ExchangeRate[]>;
  saveExchangeRate: (rate: ExchangeRate) => Promise<void>;
};

let _storage: StorageModule | null = null;

async function getStorage(): Promise<StorageModule> {
  if (_storage) return _storage;
  if (Platform.OS === 'web') {
    _storage = await import('./storage.web');
  } else {
    _storage = await import('./storage.native');
  }
  return _storage;
}

export async function initLocalDatabase(): Promise<void> {
  const s = await getStorage();
  return s.initLocalDatabase();
}

export async function loadAllSubscriptions(): Promise<SubscriptionExpense[]> {
  const s = await getStorage();
  return s.loadAllSubscriptions();
}

export async function saveSubscription(sub: SubscriptionExpense): Promise<void> {
  const s = await getStorage();
  return s.saveSubscription(sub);
}

export async function deleteSubscription(id: string): Promise<void> {
  const s = await getStorage();
  return s.deleteSubscription(id);
}

export async function loadAllAssets(): Promise<AssetExpense[]> {
  const s = await getStorage();
  return s.loadAllAssets();
}

export async function saveAsset(asset: AssetExpense): Promise<void> {
  const s = await getStorage();
  return s.saveAsset(asset);
}

export async function deleteAsset(id: string): Promise<void> {
  const s = await getStorage();
  return s.deleteAsset(id);
}

export async function loadAllCategories(): Promise<Category[]> {
  const s = await getStorage();
  return s.loadAllCategories();
}

export async function saveCategory(cat: Category): Promise<void> {
  const s = await getStorage();
  return s.saveCategory(cat);
}

export async function deleteCategory(id: string): Promise<void> {
  const s = await getStorage();
  return s.deleteCategory(id);
}

export async function loadAllBudgets(): Promise<Budget[]> {
  const s = await getStorage();
  return s.loadAllBudgets();
}

export async function saveBudget(budget: Budget): Promise<void> {
  const s = await getStorage();
  return s.saveBudget(budget);
}

export async function deleteBudget(id: string): Promise<void> {
  const s = await getStorage();
  return s.deleteBudget(id);
}

export async function saveAiReport(report: AiAnalysisReport): Promise<void> {
  const s = await getStorage();
  return s.saveAiReport(report);
}

export async function loadAiReports(): Promise<AiAnalysisReport[]> {
  const s = await getStorage();
  return s.loadAiReports();
}

export async function adoptSuggestion(suggestionId: string): Promise<void> {
  const s = await getStorage();
  return s.adoptSuggestion(suggestionId);
}

export async function loadExchangeRates(): Promise<ExchangeRate[]> {
  const s = await getStorage();
  return s.loadExchangeRates();
}

export async function saveExchangeRate(rate: ExchangeRate): Promise<void> {
  const s = await getStorage();
  return s.saveExchangeRate(rate);
}
