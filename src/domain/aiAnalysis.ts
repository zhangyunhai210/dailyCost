import type { ExpenseId, ExpenseType } from './expense';

export type SuggestionType = 'replace' | 'cancel' | 'downgrade' | 'bundle';

export interface AiSuggestion {
  id: string;
  reportId: string;
  targetExpenseId: ExpenseId;
  expenseType: ExpenseType;
  type: SuggestionType;
  title: string;
  description: string;
  potentialDailySaving: number;
  alternativeName?: string;
  alternativeUrl?: string;
  confidence: number;
  isAdopted: boolean;
  adoptedAt?: number;
}

export interface AiAnalysisReport {
  id: string;
  generatedAt: number;
  totalDailyCost: number;
  suggestions: AiSuggestion[];
  summary: string;
  benchmarkComparison: string;
  rawResponse: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
}
