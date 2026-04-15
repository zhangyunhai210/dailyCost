import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import type { SubscriptionExpense } from '@/domain/expense';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing, Radius } from '@/styles/spacing';
import { daysUntilDate } from '@/utils/dateUtils';
import { formatCurrency } from '@/utils/formatCurrency';

interface Props {
  subscriptions: SubscriptionExpense[];
  onPress?: (id: string) => void;
  limitDays?: number;
}

export function RenewalTimeline({ subscriptions, onPress, limitDays = 30 }: Props) {
  const upcoming = subscriptions
    .filter(s => s.isActive)
    .map(s => ({ ...s, daysLeft: daysUntilDate(s.nextRenewalDate) }))
    .filter(s => s.daysLeft >= 0 && s.daysLeft <= limitDays)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  if (upcoming.length === 0) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>即将续费</Text>
      {upcoming.map(sub => {
        const isUrgent = sub.daysLeft <= 3;
        const isSoon = sub.daysLeft <= 7;
        return (
          <TouchableOpacity
            key={sub.id}
            style={styles.item}
            onPress={() => onPress?.(sub.id)}
            activeOpacity={0.7}
          >
            <View style={[styles.dayBadge, isUrgent ? styles.urgent : isSoon ? styles.soon : styles.normal]}>
              <Text style={[styles.dayNum, { color: isUrgent ? Colors.danger : isSoon ? Colors.warning : Colors.primary }]}>
                {sub.daysLeft === 0 ? '今' : sub.daysLeft}
              </Text>
              {sub.daysLeft > 0 && <Text style={styles.dayUnit}>天</Text>}
            </View>
            <View style={styles.info}>
              <Text style={styles.name} numberOfLines={1}>{sub.name}</Text>
              <Text style={styles.amount}>{formatCurrency(sub.amount, sub.currency)}/{CYCLE_LABELS[sub.billingCycle]}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const CYCLE_LABELS: Record<string, string> = { weekly: '周', monthly: '月', yearly: '年' };

const styles = StyleSheet.create({
  container: { marginTop: Spacing.base },
  title: { ...Typography.h4, color: Colors.textPrimary, marginBottom: Spacing.sm },
  item: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm },
  dayBadge: { width: 44, height: 44, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center', marginRight: Spacing.md },
  urgent: { backgroundColor: Colors.dangerLight },
  soon: { backgroundColor: Colors.warningLight },
  normal: { backgroundColor: Colors.primaryLight },
  dayNum: { fontSize: 16, fontWeight: '700' },
  dayUnit: { fontSize: 9, color: Colors.textTertiary },
  info: { flex: 1 },
  name: { ...Typography.label, color: Colors.textPrimary },
  amount: { ...Typography.caption, color: Colors.textSecondary },
});
