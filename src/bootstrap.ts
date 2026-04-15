import '@ungap/structured-clone';
import { initLocalDatabase } from '@/db';
import { useExpenseStore } from '@/store/useExpenseStore';
import { useCategoryStore } from '@/store/useCategoryStore';
import { useBudgetStore } from '@/store/useBudgetStore';
import { useAiStore } from '@/store/useAiStore';
import { useCurrencyStore } from '@/store/useCurrencyStore';
import { setupNotificationHandler } from '@/services/notificationService';
import { refreshExchangeRates } from '@/services/currencyService';

let initialized = false;

export async function bootstrap(): Promise<void> {
  if (initialized) return;
  initialized = true;

  // 1. 初始化本地数据库（建表 + 种子数据）
  await initLocalDatabase();

  // 2. 并行加载所有持久化数据
  await Promise.all([
    useCategoryStore.getState().loadAll(),
    useBudgetStore.getState().loadAll(),
    useAiStore.getState().loadReports(),
    useCurrencyStore.getState().loadRates(),
  ]);

  // 3. 加载费用（依赖汇率已就绪）
  await useExpenseStore.getState().loadAll();

  // 4. 后台刷新汇率（不阻塞启动）
  refreshExchangeRates('CNY').catch(() => {});

  // 5. 配置通知处理器
  setupNotificationHandler().catch(() => {});
}
