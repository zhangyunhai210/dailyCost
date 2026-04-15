import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing, Radius, Shadow } from '@/styles/spacing';
import { formatCurrency } from '@/utils/formatCurrency';
import { dailyToMonthly, dailyToYearly } from '@/utils/costMath';

interface Props {
  totalDailyCost: number;
  currency?: string;
  subscriptionCount: number;
  assetCount: number;
}

export function DailySummaryCard({ totalDailyCost, currency = 'CNY', subscriptionCount, assetCount }: Props) {
  const monthly = dailyToMonthly(totalDailyCost);
  const yearly = dailyToYearly(totalDailyCost);

  return (
    <View style={styles.card}>
      <Text style={styles.label}>今日固定开销</Text>
      <View style={styles.mainRow}>
        <Text style={styles.amount}>{formatCurrency(totalDailyCost, currency)}</Text>
        <Text style={styles.unit}>/天</Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.row}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{formatCurrency(monthly, currency)}</Text>
          <Text style={styles.statLabel}>月度估算</Text>
        </View>
        <View style={styles.separator} />
        <View style={styles.stat}>
          <Text style={styles.statValue}>{formatCurrency(yearly, currency)}</Text>
          <Text style={styles.statLabel}>年度估算</Text>
        </View>
        <View style={styles.separator} />
        <View style={styles.stat}>
          <Text style={styles.statValue}>{subscriptionCount + assetCount}</Text>
          <Text style={styles.statLabel}>项目总数</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    ...Shadow.md,
  },
  label: { ...Typography.label, color: 'rgba(255,255,255,0.8)', marginBottom: Spacing.xs },
  mainRow: { flexDirection: 'row', alignItems: 'baseline', marginBottom: Spacing.base },
  amount: { ...Typography.h1, color: Colors.textInverse, fontWeight: '700' },
  unit: { ...Typography.body, color: 'rgba(255,255,255,0.8)', marginLeft: 4 },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginBottom: Spacing.base },
  row: { flexDirection: 'row', alignItems: 'center' },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { ...Typography.h4, color: Colors.textInverse },
  statLabel: { ...Typography.caption, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  separator: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.2)' },
});
