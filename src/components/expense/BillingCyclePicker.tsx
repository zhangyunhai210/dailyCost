import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import type { BillingCycle } from '@/domain/expense';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing, Radius } from '@/styles/spacing';

interface Props {
  value: BillingCycle;
  onChange: (cycle: BillingCycle) => void;
}

const OPTIONS: { value: BillingCycle; label: string }[] = [
  { value: 'weekly', label: '每周' },
  { value: 'monthly', label: '每月' },
  { value: 'yearly', label: '每年' },
];

export function BillingCyclePicker({ value, onChange }: Props) {
  return (
    <View style={styles.row}>
      {OPTIONS.map(opt => (
        <TouchableOpacity
          key={opt.value}
          style={[styles.option, value === opt.value && styles.selected]}
          onPress={() => onChange(opt.value)}
          activeOpacity={0.7}
        >
          <Text style={[styles.label, value === opt.value && styles.selectedLabel]}>{opt.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.sm },
  option: {
    flex: 1, paddingVertical: Spacing.sm, alignItems: 'center',
    borderRadius: Radius.md, backgroundColor: Colors.borderLight,
    borderWidth: 1.5, borderColor: 'transparent',
  },
  selected: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  label: { ...Typography.label, color: Colors.textSecondary },
  selectedLabel: { color: Colors.primary, fontWeight: '700' },
});
