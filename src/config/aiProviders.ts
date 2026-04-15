export type AiProvider = 'anthropic' | 'openai' | 'google' | 'ollama';

export interface AiProviderConfig {
  label: string;
  icon: string;
  defaultBaseUrl: string;
  defaultModel: string;
  modelPresets: string[];
  requiresApiKey: boolean;
  requiresBaseUrl: boolean;
  apiKeyPlaceholder: string;
}

export const AI_PROVIDER_CONFIGS: Record<AiProvider, AiProviderConfig> = {
  anthropic: {
    label: 'Anthropic Claude',
    icon: '◆',
    defaultBaseUrl: 'https://api.anthropic.com',
    defaultModel: 'claude-sonnet-4-5',
    modelPresets: ['claude-sonnet-4-5', 'claude-haiku-4-5-20251001', 'claude-opus-4-5'],
    requiresApiKey: true,
    requiresBaseUrl: false,
    apiKeyPlaceholder: 'sk-ant-...',
  },
  openai: {
    label: 'OpenAI / 兼容接口',
    icon: '◎',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    modelPresets: ['gpt-4o-mini', 'gpt-4o', 'gpt-3.5-turbo'],
    requiresApiKey: true,
    requiresBaseUrl: false,
    apiKeyPlaceholder: 'sk-...',
  },
  google: {
    label: 'Google Gemini',
    icon: '◈',
    defaultBaseUrl: '',
    defaultModel: 'gemini-2.0-flash',
    modelPresets: ['gemini-2.0-flash', 'gemini-1.5-pro', 'gemini-1.5-flash'],
    requiresApiKey: true,
    requiresBaseUrl: false,
    apiKeyPlaceholder: 'AIza...',
  },
  ollama: {
    label: 'Ollama 本地模型',
    icon: '◉',
    defaultBaseUrl: 'http://localhost:11434/api',
    defaultModel: 'llama3.2',
    modelPresets: ['llama3.2', 'llama3.1', 'mistral', 'qwen2.5'],
    requiresApiKey: false,
    requiresBaseUrl: true,
    apiKeyPlaceholder: '',
  },
};

export const AI_PROVIDERS: AiProvider[] = ['anthropic', 'openai', 'google', 'ollama'];
