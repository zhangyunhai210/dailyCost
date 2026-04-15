import Constants from 'expo-constants';

function getEnv(key: string): string {
  // Expo SDK 49+ 推荐通过 Constants.expoConfig.extra 或直接读取 process.env
  const value =
    (Constants.expoConfig?.extra as Record<string, string> | undefined)?.[key] ??
    (process.env[key] as string | undefined) ??
    '';
  return value;
}

export const ENV = {
  // 支持新旧两个变量名，优先读取新名称
  AI_API_KEY: getEnv('EXPO_PUBLIC_AI_API_KEY') || getEnv('EXPO_PUBLIC_CLAUDE_API_KEY'),
  /** 默认货币，可通过 settings 覆盖 */
  DEFAULT_CURRENCY: 'CNY',
  /** AI 调用最短间隔（秒） */
  AI_COOLDOWN_SECONDS: 60,
  /** 续费提醒提前天数 */
  RENEWAL_REMINDER_DAYS: 7,
} as const;
