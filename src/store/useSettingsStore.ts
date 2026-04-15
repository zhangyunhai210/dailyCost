import { create } from 'zustand';
import { Platform } from 'react-native';
import { type AiProvider, AI_PROVIDER_CONFIGS } from '@/config/aiProviders';

export const DEFAULT_CLAUDE_BASE_URL = 'https://api.anthropic.com';

const V1_STORAGE_KEY = 'dailycost.settings.v1';
const STORAGE_KEY = 'dailycost.settings.v2';

interface SettingsState {
  defaultCurrency: string;
  renewalReminderDays: number;
  notificationsEnabled: boolean;
  aiCooldownSeconds: number;
  theme: 'light' | 'dark' | 'system';

  // 多 Provider AI 配置
  aiProvider: AiProvider;
  aiModel: string;
  aiApiKey: string;
  aiBaseUrl: string;

  // 旧字段保留（空值），避免破坏现有引用
  claudeApiKey: string;
  claudeBaseUrl: string;

  setDefaultCurrency: (currency: string) => void;
  setRenewalReminderDays: (days: number) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  setAiProvider: (provider: AiProvider) => void;
  setAiModel: (model: string) => void;
  setAiApiKey: (key: string) => void;
  setAiBaseUrl: (url: string) => void;
  // 旧 setter 保留为空操作
  setClaudeApiKey: (key: string) => void;
  setClaudeBaseUrl: (url: string) => void;
}

function loadSettings(): Partial<SettingsState> {
  if (Platform.OS !== 'web') return {};
  try {
    const v2 = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (Object.keys(v2).length > 0) return v2;

    // v1 → v2 迁移
    const v1 = JSON.parse(localStorage.getItem(V1_STORAGE_KEY) || '{}');
    if (v1.claudeApiKey) {
      return {
        ...v1,
        aiProvider: 'anthropic' as AiProvider,
        aiApiKey: v1.claudeApiKey,
        aiBaseUrl: v1.claudeBaseUrl || DEFAULT_CLAUDE_BASE_URL,
        aiModel: AI_PROVIDER_CONFIGS.anthropic.defaultModel,
      };
    }
    return v1;
  } catch {
    return {};
  }
}

function persistSettings(state: Partial<SettingsState>): void {
  if (Platform.OS !== 'web') return;
  try {
    const current = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...current, ...state }));
  } catch {
    // 隐私模式忽略
  }
}

const saved = loadSettings();

export const useSettingsStore = create<SettingsState>((set) => ({
  defaultCurrency: (saved.defaultCurrency as string) ?? 'CNY',
  renewalReminderDays: (saved.renewalReminderDays as number) ?? 7,
  notificationsEnabled: (saved.notificationsEnabled as boolean) ?? true,
  aiCooldownSeconds: 60,
  theme: (saved.theme as 'light' | 'dark' | 'system') ?? 'system',

  aiProvider: (saved.aiProvider as AiProvider) ?? 'anthropic',
  aiModel: (saved.aiModel as string) ?? AI_PROVIDER_CONFIGS.anthropic.defaultModel,
  aiApiKey: (saved.aiApiKey as string) ?? '',
  aiBaseUrl: (saved.aiBaseUrl as string) ?? DEFAULT_CLAUDE_BASE_URL,

  claudeApiKey: '',
  claudeBaseUrl: '',

  setDefaultCurrency: (currency) => {
    set({ defaultCurrency: currency });
    persistSettings({ defaultCurrency: currency });
  },

  setRenewalReminderDays: (days) => {
    set({ renewalReminderDays: days });
    persistSettings({ renewalReminderDays: days });
  },

  setNotificationsEnabled: (enabled) => {
    set({ notificationsEnabled: enabled });
    persistSettings({ notificationsEnabled: enabled });
  },

  setTheme: (theme) => {
    set({ theme });
    persistSettings({ theme });
  },

  setAiProvider: (provider) => {
    const config = AI_PROVIDER_CONFIGS[provider];
    set({ aiProvider: provider, aiModel: config.defaultModel, aiBaseUrl: config.defaultBaseUrl });
    persistSettings({ aiProvider: provider, aiModel: config.defaultModel, aiBaseUrl: config.defaultBaseUrl });
  },

  setAiModel: (model) => {
    set({ aiModel: model });
    persistSettings({ aiModel: model });
  },

  setAiApiKey: (key) => {
    set({ aiApiKey: key });
    persistSettings({ aiApiKey: key });
  },

  setAiBaseUrl: (url) => {
    set({ aiBaseUrl: url });
    persistSettings({ aiBaseUrl: url });
  },

  // 旧 setter 空操作（保持向后兼容）
  setClaudeApiKey: () => {},
  setClaudeBaseUrl: () => {},
}));
