import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import type { SubscriptionExpense, AssetExpense } from '@/domain/expense';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing, Radius, Shadow } from '@/styles/spacing';
import { DailyCostBadge } from './DailyCostBadge';
import { daysUntilDate, formatDate } from '@/utils/dateUtils';
import { formatCurrency } from '@/utils/formatCurrency';

interface Props {
  expense: SubscriptionExpense | AssetExpense;
  dailyCost: number;
  defaultCurrency?: string;
  categoryName?: string;
  categoryIcon?: string;
  categoryColor?: string;
  onPress?: () => void;
  onDelete?: () => void;
}

export function ExpenseCard({
  expense, dailyCost, defaultCurrency = 'CNY',
  categoryName, categoryIcon = '📦', categoryColor = Colors.primary,
  onPress, onDelete,
}: Props) {
  const isSub = expense.type === 'subscription';
  const sub = isSub ? (expense as SubscriptionExpense) : null;
  const asset = !isSub ? (expense as AssetExpense) : null;

  const renewalDays = sub ? daysUntilDate(sub.nextRenewalDate) : null;
  const isUrgent = renewalDays !== null && renewalDays <= 7 && renewalDays >= 0;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={[styles.iconBox, { backgroundColor: categoryColor + '20' }]}>
        <Text style={styles.icon}>{categoryIcon}</Text>
      </View>

      <View style={styles.info}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>{expense.name}</Text>
          {!expense.isActive && <View style={styles.inactiveBadge}><Text style={styles.inactiveText}>已停用</Text></View>}
        </View>
        <Text style={styles.meta}>
          {isSub
            ? `${formatCurrency(sub!.amount, sub!.currency)} / ${CYCLE_LABELS[sub!.billingCycle]}`
            : `${formatCurrency(asset!.totalAmount, asset!.currency)} · ${asset!.usageYears}年`}
        </Text>
        {sub && (
          <Text style={[styles.renewal, isUrgent && styles.renewalUrgent]}>
            {renewalDays === 0 ? '今日续费' : renewalDays! < 0 ? '已过期' : `${renewalDays}天后续费 · ${formatDate(sub.nextRenewalDate)}`}
          </Text>
        )}
      </View>

      <View style={styles.right}>
        <DailyCostBadge dailyCost={dailyCost} currency={defaultCurrency} size="sm" />
        {onDelete && (
          <TouchableOpacity onPress={onDelete} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={styles.deleteIcon}>🗑</Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}

const CYCLE_LABELS: Record<string, string> = { weekly: '周', monthly: '月', yearly: '年' };

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.base,
    marginBottom: Spacing.sm,
    ...Shadow.sm,
  },
  iconBox: { width: 44, height: 44, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center', marginRight: Spacing.md },
  icon: { fontSize: 22 },
  info: { flex: 1, marginRight: Spacing.sm },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, marginBottom: 2 },
  name: { ...Typography.h4, color: Colors.textPrimary, flex: 1 },
  meta: { ...Typography.bodySmall, color: Colors.textSecondary },
  renewal: { ...Typography.caption, color: Colors.textTertiary, marginTop: 2 },
  renewalUrgent: { color: Colors.warning, fontWeight: '600' },
  inactiveBadge: { backgroundColor: Colors.border, borderRadius: Radius.full, paddingHorizontal: 6, paddingVertical: 1 },
  inactiveText: { ...Typography.caption, color: Colors.textTertiary },
  right: { alignItems: 'flex-end', gap: Spacing.xs },
  deleteIcon: { fontSize: 16, opacity: 0.5 },
});
