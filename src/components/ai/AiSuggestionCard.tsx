import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import type { AiSuggestion } from '@/domain/aiAnalysis';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing, Radius, Shadow } from '@/styles/spacing';
import { formatCurrency } from '@/utils/formatCurrency';

interface Props {
  suggestion: AiSuggestion;
  expenseName?: string;
  currency?: string;
  onAdopt?: () => void;
}

const TYPE_CONFIG: Record<string, { icon: string; label: string; color: string }> = {
  replace:   { icon: '🔄', label: '替换', color: Colors.info },
  cancel:    { icon: '❌', label: '取消', color: Colors.danger },
  downgrade: { icon: '⬇️', label: '降级', color: Colors.warning },
  bundle:    { icon: '📦', label: '捆绑', color: Colors.primary },
};

export function AiSuggestionCard({ suggestion, expenseName, currency = 'CNY', onAdopt }: Props) {
  const config = TYPE_CONFIG[suggestion.type] ?? TYPE_CONFIG.replace;

  return (
    <View style={[styles.card, suggestion.isAdopted && styles.adopted]}>
      <View style={styles.header}>
        <View style={[styles.typeBadge, { backgroundColor: config.color + '20' }]}>
          <Text style={styles.typeIcon}>{config.icon}</Text>
          <Text style={[styles.typeLabel, { color: config.color }]}>{config.label}</Text>
        </View>
        {suggestion.isAdopted && (
          <View style={styles.adoptedBadge}>
            <Text style={styles.adoptedText}>✓ 已采纳</Text>
          </View>
        )}
        <View style={styles.confidence}>
          <Text style={styles.confidenceText}>{(suggestion.confidence * 100).toFixed(0)}% 置信</Text>
        </View>
      </View>

      <Text style={styles.title}>{suggestion.title}</Text>
      {expenseName && <Text style={styles.target}>针对：{expenseName}</Text>}
      <Text style={styles.description}>{suggestion.description}</Text>

      {suggestion.alternativeName && (
        <View style={styles.alternative}>
          <Text style={styles.alternativeLabel}>推荐替代：</Text>
          <Text style={styles.alternativeName}>{suggestion.alternativeName}</Text>
        </View>
      )}

      <View style={styles.footer}>
        <View style={styles.saving}>
          <Text style={styles.savingLabel}>每日可节省</Text>
          <Text style={styles.savingAmount}>{formatCurrency(suggestion.potentialDailySaving, currency)}</Text>
        </View>

        {!suggestion.isAdopted && onAdopt && (
          <TouchableOpacity style={styles.adoptBtn} onPress={onAdopt} activeOpacity={0.8}>
            <Text style={styles.adoptText}>采纳建议</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.base,
    marginBottom: Spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
    ...Shadow.sm,
  },
  adopted: { opacity: 0.7, borderLeftColor: Colors.textTertiary },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, marginBottom: Spacing.sm },
  typeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: Spacing.sm, paddingVertical: 3, borderRadius: Radius.full },
  typeIcon: { fontSize: 12 },
  typeLabel: { ...Typography.caption, fontWeight: '600' },
  adoptedBadge: { backgroundColor: Colors.successLight, paddingHorizontal: Spacing.sm, paddingVertical: 3, borderRadius: Radius.full },
  adoptedText: { ...Typography.caption, color: Colors.success, fontWeight: '600' },
  confidence: { marginLeft: 'auto' },
  confidenceText: { ...Typography.caption, color: Colors.textTertiary },
  title: { ...Typography.h4, color: Colors.textPrimary, marginBottom: Spacing.xs },
  target: { ...Typography.caption, color: Colors.textTertiary, marginBottom: Spacing.xs },
  description: { ...Typography.bodySmall, color: Colors.textSecondary, marginBottom: Spacing.sm },
  alternative: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.infoLight, borderRadius: Radius.sm, padding: Spacing.sm, marginBottom: Spacing.sm },
  alternativeLabel: { ...Typography.caption, color: Colors.info },
  alternativeName: { ...Typography.label, color: Colors.info },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  saving: {},
  savingLabel: { ...Typography.caption, color: Colors.textTertiary },
  savingAmount: { ...Typography.h4, color: Colors.primary },
  adoptBtn: { backgroundColor: Colors.primary, paddingHorizontal: Spacing.base, paddingVertical: Spacing.xs, borderRadius: Radius.full },
  adoptText: { ...Typography.button, color: Colors.textInverse, fontSize: 13 },
});
