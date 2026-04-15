import type { SubscriptionExpense, AssetExpense } from '@/domain/expense';
import type { Category } from '@/domain/category';
import type { Budget } from '@/domain/budget';
import type { AiAnalysisReport, AiSuggestion } from '@/domain/aiAnalysis';
import type { ExchangeRate } from '@/domain/currency';
import { SYSTEM_CATEGORIES } from '@/domain/category';

const KEYS = {
  subs: 'dailycost.subs.v1',
  assets: 'dailycost.assets.v1',
  categories: 'dailycost.categories.v1',
  budgets: 'dailycost.budgets.v1',
  reports: 'dailycost.reports.v1',
  rates: 'dailycost.rates.v1',
};

function readJson<T>(key: string): T[] {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]') as T[];
  } catch {
    return [];
  }
}

function writeJson<T>(key: string, data: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // 隐私模式下忽略存储错误
  }
}

export async function initLocalDatabase(): Promise<void> {
  const cats = readJson<Category>(KEYS.categories);
  if (cats.length === 0) {
    const now = Date.now();
    const systemCats: Category[] = SYSTEM_CATEGORIES.map(c => ({ ...c, createdAt: now }));
    writeJson(KEYS.categories, systemCats);
  }
}

// ─── Subscriptions ───────────────────────────────────────────────────────────

export async function loadAllSubscriptions(): Promise<SubscriptionExpense[]> {
  return readJson<SubscriptionExpense>(KEYS.subs);
}

export async function saveSubscription(sub: SubscriptionExpense): Promise<void> {
  const all = readJson<SubscriptionExpense>(KEYS.subs);
  const idx = all.findIndex(s => s.id === sub.id);
  if (idx >= 0) all[idx] = sub;
  else all.unshift(sub);
  writeJson(KEYS.subs, all);
}

export async function deleteSubscription(id: string): Promise<void> {
  const all = readJson<SubscriptionExpense>(KEYS.subs).filter(s => s.id !== id);
  writeJson(KEYS.subs, all);
}

// ─── Assets ──────────────────────────────────────────────────────────────────

export async function loadAllAssets(): Promise<AssetExpense[]> {
  return readJson<AssetExpense>(KEYS.assets);
}

export async function saveAsset(asset: AssetExpense): Promise<void> {
  const all = readJson<AssetExpense>(KEYS.assets);
  const idx = all.findIndex(a => a.id === asset.id);
  if (idx >= 0) all[idx] = asset;
  else all.unshift(asset);
  writeJson(KEYS.assets, all);
}

export async function deleteAsset(id: string): Promise<void> {
  const all = readJson<AssetExpense>(KEYS.assets).filter(a => a.id !== id);
  writeJson(KEYS.assets, all);
}

// ─── Categories ──────────────────────────────────────────────────────────────

export async function loadAllCategories(): Promise<Category[]> {
  return readJson<Category>(KEYS.categories);
}

export async function saveCategory(cat: Category): Promise<void> {
  const all = readJson<Category>(KEYS.categories);
  const idx = all.findIndex(c => c.id === cat.id);
  if (idx >= 0) all[idx] = cat;
  else all.push(cat);
  writeJson(KEYS.categories, all);
}

export async function deleteCategory(id: string): Promise<void> {
  const all = readJson<Category>(KEYS.categories).filter(c => c.id !== id && !c.isSystem);
  writeJson(KEYS.categories, all);
}

// ─── Budgets ─────────────────────────────────────────────────────────────────

export async function loadAllBudgets(): Promise<Budget[]> {
  return readJson<Budget>(KEYS.budgets);
}

export async function saveBudget(budget: Budget): Promise<void> {
  const all = readJson<Budget>(KEYS.budgets);
  const idx = all.findIndex(b => b.id === budget.id);
  if (idx >= 0) all[idx] = budget;
  else all.push(budget);
  writeJson(KEYS.budgets, all);
}

export async function deleteBudget(id: string): Promise<void> {
  const all = readJson<Budget>(KEYS.budgets).filter(b => b.id !== id);
  writeJson(KEYS.budgets, all);
}

// ─── AI Reports ──────────────────────────────────────────────────────────────

export async function saveAiReport(report: AiAnalysisReport): Promise<void> {
  const all = readJson<AiAnalysisReport>(KEYS.reports);
  all.unshift(report);
  writeJson(KEYS.reports, all.slice(0, 10));
}

export async function loadAiReports(): Promise<AiAnalysisReport[]> {
  return readJson<AiAnalysisReport>(KEYS.reports);
}

export async function adoptSuggestion(suggestionId: string): Promise<void> {
  const reports = readJson<AiAnalysisReport>(KEYS.reports);
  for (const r of reports) {
    const s = r.suggestions.find((sg: AiSuggestion) => sg.id === suggestionId);
    if (s) {
      s.isAdopted = true;
      s.adoptedAt = Date.now();
    }
  }
  writeJson(KEYS.reports, reports);
}

// ─── Exchange Rates ───────────────────────────────────────────────────────────

export async function loadExchangeRates(): Promise<ExchangeRate[]> {
  return readJson<ExchangeRate>(KEYS.rates);
}

export async function saveExchangeRate(rate: ExchangeRate): Promise<void> {
  const all = readJson<ExchangeRate>(KEYS.rates);
  const idx = all.findIndex(r => r.base === rate.base && r.target === rate.target);
  if (idx >= 0) all[idx] = rate;
  else all.push(rate);
  writeJson(KEYS.rates, all);
}
