type CsvRow = Record<string, string | number | boolean | null | undefined>;

function escapeCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsv(headers: string[], rows: CsvRow[]): string {
  const lines: string[] = [headers.map(escapeCell).join(',')];
  for (const row of rows) {
    lines.push(headers.map(h => escapeCell(row[h])).join(','));
  }
  return lines.join('\n');
}

export function subscriptionsToCsv(
  subs: Array<{
    name: string;
    amount: number;
    currency: string;
    billingCycle: string;
    dailyCost: number;
    nextRenewalDate: number;
    isActive: boolean;
    notes: string;
  }>,
): string {
  const headers = ['名称', '金额', '货币', '账单周期', '每日成本(CNY)', '下次续费', '状态', '备注'];
  const rows = subs.map(s => ({
    '名称': s.name,
    '金额': s.amount,
    '货币': s.currency,
    '账单周期': s.billingCycle,
    '每日成本(CNY)': s.dailyCost.toFixed(4),
    '下次续费': new Date(s.nextRenewalDate).toLocaleDateString('zh-CN'),
    '状态': s.isActive ? '活跃' : '已停用',
    '备注': s.notes,
  }));
  return buildCsv(headers, rows);
}

export function assetsToCsv(
  assets: Array<{
    name: string;
    totalAmount: number;
    currency: string;
    purchaseDate: number;
    usageYears: number;
    residualValue: number;
    dailyCost: number;
    isActive: boolean;
    notes: string;
  }>,
): string {
  const headers = ['名称', '总价', '货币', '购买日期', '使用年限', '残值', '每日摊销(CNY)', '状态', '备注'];
  const rows = assets.map(a => ({
    '名称': a.name,
    '总价': a.totalAmount,
    '货币': a.currency,
    '购买日期': new Date(a.purchaseDate).toLocaleDateString('zh-CN'),
    '使用年限': a.usageYears,
    '残值': a.residualValue,
    '每日摊销(CNY)': a.dailyCost.toFixed(4),
    '状态': a.isActive ? '使用中' : '已退役',
    '备注': a.notes,
  }));
  return buildCsv(headers, rows);
}
