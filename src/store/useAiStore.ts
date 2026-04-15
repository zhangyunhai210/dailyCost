import { create } from 'zustand';
import type { AiAnalysisReport, AiSuggestion } from '@/domain/aiAnalysis';
import { loadAiReports, saveAiReport, adoptSuggestion } from '@/db';

type AiStatus = 'idle' | 'loading' | 'streaming' | 'done' | 'error';

interface AiState {
  status: AiStatus;
  streamingText: string;
  reports: AiAnalysisReport[];
  lastAnalyzedAt: number | null;
  error: string | null;
  isLoaded: boolean;

  loadReports: () => Promise<void>;
  startAnalysis: () => void;
  appendStreamChunk: (chunk: string) => void;
  finishAnalysis: (report: AiAnalysisReport) => Promise<void>;
  setError: (msg: string) => void;
  adoptSuggestion: (suggestionId: string) => Promise<void>;
  reset: () => void;
  canAnalyze: (cooldownSeconds: number) => boolean;
  getLatestReport: () => AiAnalysisReport | null;
  getAllSuggestions: () => AiSuggestion[];
  getAdoptedSavings: () => number;
}

export const useAiStore = create<AiState>((set, get) => ({
  status: 'idle',
  streamingText: '',
  reports: [],
  lastAnalyzedAt: null,
  error: null,
  isLoaded: false,

  loadReports: async () => {
    const reports = await loadAiReports();
    set({ reports, isLoaded: true });
  },

  startAnalysis: () => {
    set({ status: 'loading', streamingText: '', error: null });
  },

  appendStreamChunk: (chunk) => {
    set(state => ({
      status: 'streaming',
      streamingText: state.streamingText + chunk,
    }));
  },

  finishAnalysis: async (report) => {
    await saveAiReport(report);
    set(state => ({
      status: 'done',
      reports: [report, ...state.reports].slice(0, 10),
      lastAnalyzedAt: report.generatedAt,
    }));
  },

  setError: (msg) => {
    set({ status: 'error', error: msg });
  },

  adoptSuggestion: async (suggestionId) => {
    await adoptSuggestion(suggestionId);
    set(state => ({
      reports: state.reports.map(r => ({
        ...r,
        suggestions: r.suggestions.map(s =>
          s.id === suggestionId
            ? { ...s, isAdopted: true, adoptedAt: Date.now() }
            : s,
        ),
      })),
    }));
  },

  reset: () => {
    set({ status: 'idle', streamingText: '', error: null });
  },

  canAnalyze: (cooldownSeconds) => {
    const { lastAnalyzedAt } = get();
    if (!lastAnalyzedAt) return true;
    return Date.now() - lastAnalyzedAt > cooldownSeconds * 1000;
  },

  getLatestReport: () => get().reports[0] ?? null,

  getAllSuggestions: () => get().reports.flatMap(r => r.suggestions),

  getAdoptedSavings: () => {
    return get().reports
      .flatMap(r => r.suggestions)
      .filter(s => s.isAdopted)
      .reduce((sum, s) => sum + s.potentialDailySaving, 0);
  },
}));
