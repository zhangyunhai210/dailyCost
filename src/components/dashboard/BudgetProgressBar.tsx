import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { BudgetStatus } from '@/domain/budget';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing, Radius } from '@/styles/spacing';
import { formatCurrency } from '@/utils/formatCurrency';

interface Props {
  status: BudgetStatus;
  categoryName?: string;
  categoryIcon?: string;
  currency?: string;
}

export function BudgetProgressBar({ status, categoryName, categoryIcon = '💰', currency = 'CNY' }: Props) {
  const pct = Math.min(1, status.percentage);
  const color = status.isExceeded ? Colors.danger : status.isNearLimit ? Colors.warning : Colors.primary;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.icon}>{categoryIcon}</Text>
        <Text style={styles.name}>{categoryName ?? (status.categoryId ? '分类预算' : '总预算')}</Text>
        <Text style={[styles.pct, { color }]}>{(status.percentage * 100).toFixed(0)}%</Text>
      </View>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct * 100}%`, backgroundColor: color }]} />
      </View>

      <View style={styles.footer}>
        <Text style={styles.spent}>{formatCurrency(status.spent, currency)} 已用</Text>
        <Text style={styles.budget}>预算 {formatCurrency(status.budgetAmount, currency)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: Spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.xs },
  icon: { fontSize: 14, marginRight: Spacing.xs },
  name: { ...Typography.label, color: Colors.textPrimary, flex: 1 },
  pct: { ...Typography.label, fontWeight: '700' },
  track: { height: 6, backgroundColor: Colors.borderLight, borderRadius: Radius.full, overflow: 'hidden', marginBottom: 4 },
  fill: { height: '100%', borderRadius: Radius.full },
  footer: { flexDirection: 'row', justifyContent: 'space-between' },
  spent: { ...Typography.caption, color: Colors.textSecondary },
  budget: { ...Typography.caption, color: Colors.textTertiary },
});
