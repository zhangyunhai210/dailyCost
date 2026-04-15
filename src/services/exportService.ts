import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import type { SubscriptionExpense, AssetExpense, DailyCostSnapshot } from '@/domain/expense';
import { subscriptionsToCsv, assetsToCsv } from '@/utils/csvBuilder';

export async function exportToCsv(
  subscriptions: SubscriptionExpense[],
  assets: AssetExpense[],
  snapshots: DailyCostSnapshot[],
): Promise<void> {
  const snapshotMap = new Map(snapshots.map(s => [s.expenseId, s.dailyCost]));

  const subCsvData = subscriptions.map(s => ({
    ...s,
    dailyCost: snapshotMap.get(s.id) ?? 0,
  }));

  const assetCsvData = assets.map(a => ({
    ...a,
    dailyCost: snapshotMap.get(a.id) ?? 0,
  }));

  const subCsv = subscriptionsToCsv(subCsvData);
  const assetCsv = assetsToCsv(assetCsvData);
  const fullCsv = `=== 订阅费用 ===\n${subCsv}\n\n=== 长期资产 ===\n${assetCsv}`;

  if (Platform.OS === 'web') {
    // Web: 触发浏览器下载
    const blob = new Blob(['\uFEFF' + fullCsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dailycost_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }

  const fileName = `dailycost_${new Date().toISOString().slice(0, 10)}.csv`;
  const fileUri = (FileSystem.documentDirectory ?? '') + fileName;

  await FileSystem.writeAsStringAsync(fileUri, '\uFEFF' + fullCsv, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  const isAvailable = await Sharing.isAvailableAsync();
  if (isAvailable) {
    await Sharing.shareAsync(fileUri, {
      mimeType: 'text/csv',
      dialogTitle: '导出每日开销报告',
      UTI: 'public.comma-separated-values-text',
    });
  }
}
