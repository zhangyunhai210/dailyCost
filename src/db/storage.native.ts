import * as SQLite from 'expo-sqlite';

import type { SubscriptionExpense, AssetExpense } from '@/domain/expense';
import type { Category } from '@/domain/category';
import type { Budget } from '@/domain/budget';
import type { AiAnalysisReport, AiSuggestion } from '@/domain/aiAnalysis';
import type { ExchangeRate } from '@/domain/currency';
import { SYSTEM_CATEGORIES } from '@/domain/category';

let dbSingleton: SQLite.SQLiteDatabase | null = null;
const SCHEMA_VERSION = 1;

export async function initLocalDatabase(): Promise<void> {
  if (dbSingleton) return;
  const db = await SQLite.openDatabaseAsync('dailycost.db');
  await db.execAsync(`PRAGMA journal_mode = WAL;`);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      category_id TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'CNY',
      billing_cycle TEXT NOT NULL,
      start_date INTEGER NOT NULL,
      next_renewal INTEGER NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      tags TEXT NOT NULL DEFAULT '[]',
      notes TEXT NOT NULL DEFAULT '',
      replaced_by TEXT,
      saved_amount REAL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      category_id TEXT NOT NULL,
      total_amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'CNY',
      purchase_date INTEGER NOT NULL,
      usage_years REAL NOT NULL,
      depreciation_method TEXT NOT NULL DEFAULT 'straight_line',
      residual_value REAL NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      tags TEXT NOT NULL DEFAULT '[]',
      notes TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      icon TEXT NOT NULL,
      color TEXT NOT NULL,
      is_system INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY NOT NULL,
      category_id TEXT,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'CNY',
      period TEXT NOT NULL,
      alert_threshold REAL NOT NULL DEFAULT 0.8,
      is_enabled INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_reports (
      id TEXT PRIMARY KEY NOT NULL,
      generated_at INTEGER NOT NULL,
      total_daily REAL NOT NULL,
      summary TEXT NOT NULL,
      benchmark_cmp TEXT NOT NULL,
      raw_response TEXT NOT NULL,
      model TEXT NOT NULL,
      input_tokens INTEGER NOT NULL DEFAULT 0,
      output_tokens INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS ai_suggestions (
      id TEXT PRIMARY KEY NOT NULL,
      report_id TEXT NOT NULL,
      target_expense_id TEXT NOT NULL,
      expense_type TEXT NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      potential_daily_save REAL NOT NULL,
      alternative_name TEXT,
      alternative_url TEXT,
      confidence REAL NOT NULL,
      is_adopted INTEGER NOT NULL DEFAULT 0,
      adopted_at INTEGER,
      FOREIGN KEY (report_id) REFERENCES ai_reports(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS exchange_rates (
      base TEXT NOT NULL,
      target TEXT NOT NULL,
      rate REAL NOT NULL,
      fetched_at INTEGER NOT NULL,
      PRIMARY KEY (base, target)
    );

    CREATE INDEX IF NOT EXISTS idx_sub_active ON subscriptions (is_active, next_renewal);
    CREATE INDEX IF NOT EXISTS idx_sub_category ON subscriptions (category_id);
    CREATE INDEX IF NOT EXISTS idx_asset_active ON assets (is_active, purchase_date);
    CREATE INDEX IF NOT EXISTS idx_asset_category ON assets (category_id);
    CREATE INDEX IF NOT EXISTS idx_sugg_report ON ai_suggestions (report_id);
    CREATE INDEX IF NOT EXISTS idx_sugg_adopted ON ai_suggestions (is_adopted);
  `);

  const verRow = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM meta WHERE key = 'schema_version'",
  );
  if (!verRow) {
    await db.runAsync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', [
      'schema_version',
      String(SCHEMA_VERSION),
    ]);
  }

  dbSingleton = db;

  const catCount = await db.getFirstAsync<{ c: number }>('SELECT COUNT(*) as c FROM categories');
  if (catCount && catCount.c === 0) {
    await seedSystemCategories(db);
  }

  const subCount = await db.getFirstAsync<{ c: number }>('SELECT COUNT(*) as c FROM subscriptions');
  const assetCount = await db.getFirstAsync<{ c: number }>('SELECT COUNT(*) as c FROM assets');
  if (subCount?.c === 0 && assetCount?.c === 0) {
    await seedDemoData(db);
  }
}

function getDb(): SQLite.SQLiteDatabase {
  if (!dbSingleton) throw new Error('DB not initialized');
  return dbSingleton;
}

// ─── Subscriptions ───────────────────────────────────────────────────────────

function rowToSubscription(row: Record<string, unknown>): SubscriptionExpense {
  return {
    id: row.id as string,
    type: 'subscription',
    name: row.name as string,
    categoryId: row.category_id as string,
    amount: row.amount as number,
    currency: row.currency as string,
    billingCycle: row.billing_cycle as SubscriptionExpense['billingCycle'],
    startDate: row.start_date as number,
    nextRenewalDate: row.next_renewal as number,
    isActive: Boolean(row.is_active),
    tags: JSON.parse((row.tags as string) || '[]') as string[],
    notes: (row.notes as string) || '',
    createdAt: row.created_at as number,
    updatedAt: row.updated_at as number,
    replacedBy: (row.replaced_by as string | undefined) || undefined,
    savedAmount: (row.saved_amount as number | undefined) || undefined,
  };
}

export async function loadAllSubscriptions(): Promise<SubscriptionExpense[]> {
  const db = getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM subscriptions ORDER BY created_at DESC',
  );
  return rows.map(rowToSubscription);
}

export async function saveSubscription(sub: SubscriptionExpense): Promise<void> {
  const db = getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO subscriptions
     (id, name, category_id, amount, currency, billing_cycle, start_date, next_renewal,
      is_active, tags, notes, replaced_by, saved_amount, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      sub.id, sub.name, sub.categoryId, sub.amount, sub.currency,
      sub.billingCycle, sub.startDate, sub.nextRenewalDate,
      sub.isActive ? 1 : 0, JSON.stringify(sub.tags), sub.notes,
      sub.replacedBy ?? null, sub.savedAmount ?? null,
      sub.createdAt, sub.updatedAt,
    ],
  );
}

export async function deleteSubscription(id: string): Promise<void> {
  const db = getDb();
  await db.runAsync('DELETE FROM subscriptions WHERE id = ?', [id]);
}

// ─── Assets ──────────────────────────────────────────────────────────────────

function rowToAsset(row: Record<string, unknown>): AssetExpense {
  return {
    id: row.id as string,
    type: 'asset',
    name: row.name as string,
    categoryId: row.category_id as string,
    totalAmount: row.total_amount as number,
    currency: row.currency as string,
    purchaseDate: row.purchase_date as number,
    usageYears: row.usage_years as number,
    depreciationMethod: 'straight_line',
    residualValue: row.residual_value as number,
    isActive: Boolean(row.is_active),
    tags: JSON.parse((row.tags as string) || '[]') as string[],
    notes: (row.notes as string) || '',
    createdAt: row.created_at as number,
    updatedAt: row.updated_at as number,
  };
}

export async function loadAllAssets(): Promise<AssetExpense[]> {
  const db = getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM assets ORDER BY created_at DESC',
  );
  return rows.map(rowToAsset);
}

export async function saveAsset(asset: AssetExpense): Promise<void> {
  const db = getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO assets
     (id, name, category_id, total_amount, currency, purchase_date, usage_years,
      depreciation_method, residual_value, is_active, tags, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      asset.id, asset.name, asset.categoryId, asset.totalAmount, asset.currency,
      asset.purchaseDate, asset.usageYears, asset.depreciationMethod,
      asset.residualValue, asset.isActive ? 1 : 0,
      JSON.stringify(asset.tags), asset.notes,
      asset.createdAt, asset.updatedAt,
    ],
  );
}

export async function deleteAsset(id: string): Promise<void> {
  const db = getDb();
  await db.runAsync('DELETE FROM assets WHERE id = ?', [id]);
}

// ─── Categories ──────────────────────────────────────────────────────────────

function rowToCategory(row: Record<string, unknown>): Category {
  return {
    id: row.id as string,
    name: row.name as string,
    icon: row.icon as string,
    color: row.color as string,
    isSystem: Boolean(row.is_system),
    sortOrder: row.sort_order as number,
    createdAt: row.created_at as number,
  };
}

export async function loadAllCategories(): Promise<Category[]> {
  const db = getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM categories ORDER BY sort_order ASC',
  );
  return rows.map(rowToCategory);
}

export async function saveCategory(cat: Category): Promise<void> {
  const db = getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO categories (id, name, icon, color, is_system, sort_order, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [cat.id, cat.name, cat.icon, cat.color, cat.isSystem ? 1 : 0, cat.sortOrder, cat.createdAt],
  );
}

export async function deleteCategory(id: string): Promise<void> {
  const db = getDb();
  await db.runAsync('DELETE FROM categories WHERE id = ? AND is_system = 0', [id]);
}

// ─── Budgets ─────────────────────────────────────────────────────────────────

function rowToBudget(row: Record<string, unknown>): Budget {
  return {
    id: row.id as string,
    categoryId: (row.category_id as string | null) || null,
    amount: row.amount as number,
    currency: row.currency as string,
    period: row.period as Budget['period'],
    alertThreshold: row.alert_threshold as number,
    isEnabled: Boolean(row.is_enabled),
    createdAt: row.created_at as number,
  };
}

export async function loadAllBudgets(): Promise<Budget[]> {
  const db = getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM budgets ORDER BY created_at ASC',
  );
  return rows.map(rowToBudget);
}

export async function saveBudget(budget: Budget): Promise<void> {
  const db = getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO budgets
     (id, category_id, amount, currency, period, alert_threshold, is_enabled, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      budget.id, budget.categoryId, budget.amount, budget.currency,
      budget.period, budget.alertThreshold, budget.isEnabled ? 1 : 0, budget.createdAt,
    ],
  );
}

export async function deleteBudget(id: string): Promise<void> {
  const db = getDb();
  await db.runAsync('DELETE FROM budgets WHERE id = ?', [id]);
}

// ─── AI Reports ──────────────────────────────────────────────────────────────

export async function saveAiReport(report: AiAnalysisReport): Promise<void> {
  const db = getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO ai_reports
     (id, generated_at, total_daily, summary, benchmark_cmp, raw_response, model, input_tokens, output_tokens)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      report.id, report.generatedAt, report.totalDailyCost,
      report.summary, report.benchmarkComparison, report.rawResponse,
      report.model, report.inputTokens, report.outputTokens,
    ],
  );
  for (const s of report.suggestions) {
    await saveAiSuggestion(s);
  }
}

async function saveAiSuggestion(s: AiSuggestion): Promise<void> {
  const db = getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO ai_suggestions
     (id, report_id, target_expense_id, expense_type, type, title, description,
      potential_daily_save, alternative_name, alternative_url, confidence, is_adopted, adopted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      s.id, s.reportId, s.targetExpenseId, s.expenseType, s.type,
      s.title, s.description, s.potentialDailySaving,
      s.alternativeName ?? null, s.alternativeUrl ?? null,
      s.confidence, s.isAdopted ? 1 : 0, s.adoptedAt ?? null,
    ],
  );
}

export async function loadAiReports(): Promise<AiAnalysisReport[]> {
  const db = getDb();
  const reportRows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM ai_reports ORDER BY generated_at DESC LIMIT 10',
  );
  const reports: AiAnalysisReport[] = [];
  for (const row of reportRows) {
    const suggRows = await db.getAllAsync<Record<string, unknown>>(
      'SELECT * FROM ai_suggestions WHERE report_id = ?',
      [row.id as string],
    );
    reports.push({
      id: row.id as string,
      generatedAt: row.generated_at as number,
      totalDailyCost: row.total_daily as number,
      summary: row.summary as string,
      benchmarkComparison: row.benchmark_cmp as string,
      rawResponse: row.raw_response as string,
      model: row.model as string,
      inputTokens: row.input_tokens as number,
      outputTokens: row.output_tokens as number,
      suggestions: suggRows.map(s => ({
        id: s.id as string,
        reportId: s.report_id as string,
        targetExpenseId: s.target_expense_id as string,
        expenseType: s.expense_type as AiSuggestion['expenseType'],
        type: s.type as AiSuggestion['type'],
        title: s.title as string,
        description: s.description as string,
        potentialDailySaving: s.potential_daily_save as number,
        alternativeName: (s.alternative_name as string | null) || undefined,
        alternativeUrl: (s.alternative_url as string | null) || undefined,
        confidence: s.confidence as number,
        isAdopted: Boolean(s.is_adopted),
        adoptedAt: (s.adopted_at as number | null) || undefined,
      })),
    });
  }
  return reports;
}

export async function adoptSuggestion(suggestionId: string): Promise<void> {
  const db = getDb();
  await db.runAsync(
    'UPDATE ai_suggestions SET is_adopted = 1, adopted_at = ? WHERE id = ?',
    [Date.now(), suggestionId],
  );
}

// ─── Exchange Rates ───────────────────────────────────────────────────────────

export async function loadExchangeRates(): Promise<ExchangeRate[]> {
  const db = getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>('SELECT * FROM exchange_rates');
  return rows.map(r => ({
    base: r.base as string,
    target: r.target as string,
    rate: r.rate as number,
    fetchedAt: r.fetched_at as number,
  }));
}

export async function saveExchangeRate(rate: ExchangeRate): Promise<void> {
  const db = getDb();
  await db.runAsync(
    'INSERT OR REPLACE INTO exchange_rates (base, target, rate, fetched_at) VALUES (?, ?, ?, ?)',
    [rate.base, rate.target, rate.rate, rate.fetchedAt],
  );
}

// ─── Seed Data ────────────────────────────────────────────────────────────────

async function seedSystemCategories(db: SQLite.SQLiteDatabase): Promise<void> {
  const now = Date.now();
  for (const cat of SYSTEM_CATEGORIES) {
    await db.runAsync(
      `INSERT OR IGNORE INTO categories (id, name, icon, color, is_system, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [cat.id, cat.name, cat.icon, cat.color, 1, cat.sortOrder, now],
    );
  }
}

async function seedDemoData(db: SQLite.SQLiteDatabase): Promise<void> {
  const now = Date.now();
  const ms30d = 30 * 24 * 3600 * 1000;

  const demoSubs = [
    {
      id: 'demo_netflix', name: 'Netflix 标准', category_id: 'cat_entertainment',
      amount: 68, currency: 'CNY', billing_cycle: 'monthly',
      start_date: now - ms30d * 3, next_renewal: now + ms30d,
    },
    {
      id: 'demo_spotify', name: 'Spotify 个人', category_id: 'cat_entertainment',
      amount: 11.99, currency: 'USD', billing_cycle: 'monthly',
      start_date: now - ms30d * 6, next_renewal: now + 15 * 24 * 3600 * 1000,
    },
    {
      id: 'demo_notion', name: 'Notion Plus', category_id: 'cat_productivity',
      amount: 96, currency: 'CNY', billing_cycle: 'yearly',
      start_date: now - ms30d * 2, next_renewal: now + ms30d * 10,
    },
    {
      id: 'demo_icloud', name: 'iCloud 50GB', category_id: 'cat_hardware',
      amount: 6, currency: 'CNY', billing_cycle: 'monthly',
      start_date: now - ms30d * 12, next_renewal: now + 7 * 24 * 3600 * 1000,
    },
  ];

  for (const s of demoSubs) {
    await db.runAsync(
      `INSERT OR IGNORE INTO subscriptions
       (id, name, category_id, amount, currency, billing_cycle, start_date, next_renewal,
        is_active, tags, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, '[]', '', ?, ?)`,
      [s.id, s.name, s.category_id, s.amount, s.currency, s.billing_cycle,
       s.start_date, s.next_renewal, now, now],
    );
  }

  const demoAssets = [
    {
      id: 'demo_iphone', name: 'iPhone 15 Pro', category_id: 'cat_hardware',
      total_amount: 8999, currency: 'CNY', purchase_date: now - ms30d * 6,
      usage_years: 3, residual_value: 0,
    },
    {
      id: 'demo_macbook', name: 'MacBook Pro 14"', category_id: 'cat_hardware',
      total_amount: 15999, currency: 'CNY', purchase_date: now - ms30d * 12,
      usage_years: 4, residual_value: 2000,
    },
  ];

  for (const a of demoAssets) {
    await db.runAsync(
      `INSERT OR IGNORE INTO assets
       (id, name, category_id, total_amount, currency, purchase_date, usage_years,
        depreciation_method, residual_value, is_active, tags, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'straight_line', ?, 1, '[]', '', ?, ?)`,
      [a.id, a.name, a.category_id, a.total_amount, a.currency,
       a.purchase_date, a.usage_years, a.residual_value, now, now],
    );
  }
}
