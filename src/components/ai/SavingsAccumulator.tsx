import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing, Radius, Shadow } from '@/styles/spacing';
import { formatCurrency } from '@/utils/formatCurrency';
import { dailyToMonthly } from '@/utils/costMath';

interface Props {
  totalDailySaving: number;
  adoptedCount: number;
  currency?: string;
}

export function SavingsAccumulator({ totalDailySaving, adoptedCount, currency = 'CNY' }: Props) {
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (adoptedCount === 0) return;
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.08, duration: 200, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();
  }, [adoptedCount, scale]);

  if (adoptedCount === 0) return null;

  return (
    <Animated.View style={[styles.card, { transform: [{ scale }] }]}>
      <Text style={styles.emoji}>🎉</Text>
      <View style={styles.info}>
        <Text style={styles.label}>已采纳 {adoptedCount} 条建议</Text>
        <Text style={styles.saving}>
          每日节省 <Text style={styles.amount}>{formatCurrency(totalDailySaving, currency)}</Text>
        </Text>
        <Text style={styles.monthly}>
          月度节省约 {formatCurrency(dailyToMonthly(totalDailySaving), currency)}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.successLight,
    borderRadius: Radius.lg,
    padding: Spacing.base,
    marginBottom: Spacing.base,
    ...Shadow.sm,
  },
  emoji: { fontSize: 32, marginRight: Spacing.md },
  info: { flex: 1 },
  label: { ...Typography.label, color: Colors.primary, marginBottom: 2 },
  saving: { ...Typography.body, color: Colors.textPrimary },
  amount: { fontWeight: '700', color: Colors.primary },
  monthly: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
});
