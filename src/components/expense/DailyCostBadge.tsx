import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing, Radius } from '@/styles/spacing';
import { getCurrencySymbol } from '@/utils/formatCurrency';

interface Props {
  dailyCost: number;
  currency?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function DailyCostBadge({ dailyCost, currency = 'CNY', size = 'md' }: Props) {
  const symbol = getCurrencySymbol(currency);
  const value = dailyCost < 0.01 ? '<0.01' : dailyCost < 10 ? dailyCost.toFixed(2) : dailyCost.toFixed(1);

  return (
    <View style={[styles.badge, styles[size]]}>
      <Text style={[styles.symbol, styles[`symbol_${size}`]]}>{symbol}</Text>
      <Text style={[styles.value, styles[`value_${size}`]]}>{value}</Text>
      <Text style={[styles.label, styles[`label_${size}`]]}>/天</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  sm: { paddingHorizontal: Spacing.xs, paddingVertical: 1 },
  md: { paddingHorizontal: Spacing.sm, paddingVertical: 2 },
  lg: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs },

  symbol: { color: Colors.primary, fontWeight: '600' },
  symbol_sm: { fontSize: 10 },
  symbol_md: { fontSize: 12 },
  symbol_lg: { fontSize: 14 },

  value: { color: Colors.primary, fontWeight: '700' },
  value_sm: { fontSize: 12 },
  value_md: { fontSize: 15 },
  value_lg: { fontSize: 20 },

  label: { color: Colors.primary },
  label_sm: { fontSize: 9 },
  label_md: { fontSize: 11 },
  label_lg: { fontSize: 12 },
});
