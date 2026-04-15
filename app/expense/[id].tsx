import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useExpenseStore } from '@/store/useExpenseStore';
import { useCategoryStore } from '@/store/useCategoryStore';
import { useAiStore } from '@/store/useAiStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { DailyCostBadge } from '@/components/expense/DailyCostBadge';
import { AiSuggestionCard } from '@/components/ai/AiSuggestionCard';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatDate, daysUntilDate, assetRemainingDays, daysSincePurchase } from '@/utils/dateUtils';
import { dailyToMonthly, dailyToYearly } from '@/utils/costMath';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing, Radius, Shadow } from '@/styles/spacing';

export default function ExpenseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { subscriptions, assets, snapshots } = useExpenseStore();
  const categories = useCategoryStore(s => s.categories);
  const { getAllSuggestions, adoptSuggestion } = useAiStore();
  const defaultCurrency = useSettingsStore(s => s.defaultCurrency);

  const expense = useMemo(
    () => subscriptions.find(s => s.id === id) ?? assets.find(a => a.id === id),
    [id, subscriptions, assets],
  );
  const snapshot = snapshots.find(s => s.expenseId === id);
  const category = categories.find(c => c.id === expense?.categoryId);
  const suggestions = getAllSuggestions().filter(s => s.targetExpenseId === id);

  if (!expense) {
    return (
      <View style={styles.notFound}>
        <Text style={styles.notFoundText}>找不到该费用项目</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>返回</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isSub = expense.type === 'subscription';
  const sub = isSub ? expense as typeof subscriptions[0] : null;
  const asset = !isSub ? expense as typeof assets[0] : null;

  const dailyCost = snapshot?.dailyCost ?? 0;
  const CYCLE_LABELS: Record<string, string> = { weekly: '每周', monthly: '每月', yearly: '每年' };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backBtn}>← 返回</Text>
        </TouchableOpacity>
        <Text style={styles.title}>费用详情</Text>
        <View style={{ width: 48 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* 主卡片 */}
        <View style={styles.mainCard}>
          <View style={styles.mainHeader}>
            <View style={[styles.iconBox, { backgroundColor: (category?.color ?? Colors.primary) + '20' }]}>
              <Text style={styles.icon}>{category?.icon ?? '📦'}</Text>
            </View>
            <View style={styles.mainInfo}>
              <Text style={styles.expenseName}>{expense.name}</Text>
              <Text style={styles.categoryName}>{category?.name ?? '未分类'}</Text>
            </View>
            {!expense.isActive && <View style={styles.inactiveBadge}><Text style={styles.inactiveText}>已停用</Text></View>}
          </View>

          <View style={styles.costSection}>
            <DailyCostBadge dailyCost={dailyCost} currency={defaultCurrency} size="lg" />
            <View style={styles.costBreakdown}>
              <Text style={styles.costItem}>月度：{formatCurrency(dailyToMonthly(dailyCost), defaultCurrency)}</Text>
              <Text style={styles.costItem}>年度：{formatCurrency(dailyToYearly(dailyCost), defaultCurrency)}</Text>
            </View>
          </View>
        </View>

        {/* 详情信息 */}
        <View style={styles.detailCard}>
          <Text style={styles.detailTitle}>详细信息</Text>
          {sub && (
            <>
              <DetailRow label="费用" value={`${formatCurrency(sub.amount, sub.currency)} / ${CYCLE_LABELS[sub.billingCycle]}`} />
              <DetailRow label="开始日期" value={formatDate(sub.startDate)} />
              <DetailRow label="下次续费" value={`${formatDate(sub.nextRenewalDate)}（${daysUntilDate(sub.nextRenewalDate)}天后）`} />
            </>
          )}
          {asset && (
            <>
              <DetailRow label="购买总价" value={formatCurrency(asset.totalAmount, asset.currency)} />
              <DetailRow label="购买日期" value={formatDate(asset.purchaseDate)} />
              <DetailRow label="使用年限" value={`${asset.usageYears} 年`} />
              <DetailRow label="残值" value={formatCurrency(asset.residualValue, asset.currency)} />
              <DetailRow label="已使用" value={`${daysSincePurchase(asset.purchaseDate)} 天`} />
              <DetailRow label="剩余" value={`${assetRemainingDays(asset.purchaseDate, asset.usageYears)} 天`} />
            </>
          )}
          {expense.notes ? <DetailRow label="备注" value={expense.notes} /> : null}
          <DetailRow label="添加时间" value={formatDate(expense.createdAt)} />
        </View>

        {/* AI 建议 */}
        {suggestions.length > 0 && (
          <View style={styles.suggestionsSection}>
            <Text style={styles.detailTitle}>AI 优化建议</Text>
            {suggestions.map(s => (
              <AiSuggestionCard
                key={s.id}
                suggestion={s}
                currency={defaultCurrency}
                onAdopt={() => adoptSuggestion(s.id)}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={detailStyles.row}>
      <Text style={detailStyles.label}>{label}</Text>
      <Text style={detailStyles.value}>{value}</Text>
    </View>
  );
}

const detailStyles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  label: { ...Typography.bodySmall, color: Colors.textSecondary, flex: 1 },
  value: { ...Typography.bodySmall, color: Colors.textPrimary, flex: 2, textAlign: 'right' },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.base, paddingTop: Spacing.lg },
  backBtn: { ...Typography.body, color: Colors.primary },
  title: { ...Typography.h3, color: Colors.textPrimary },
  content: { padding: Spacing.base, paddingBottom: Spacing.xxl },
  mainCard: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.base, marginBottom: Spacing.base, ...Shadow.sm },
  mainHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.base },
  iconBox: { width: 52, height: 52, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center', marginRight: Spacing.md },
  icon: { fontSize: 26 },
  mainInfo: { flex: 1 },
  expenseName: { ...Typography.h3, color: Colors.textPrimary },
  categoryName: { ...Typography.bodySmall, color: Colors.textSecondary },
  inactiveBadge: { backgroundColor: Colors.border, borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 3 },
  inactiveText: { ...Typography.caption, color: Colors.textTertiary },
  costSection: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  costBreakdown: { alignItems: 'flex-end' },
  costItem: { ...Typography.bodySmall, color: Colors.textSecondary },
  detailCard: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.base, marginBottom: Spacing.base, ...Shadow.sm },
  detailTitle: { ...Typography.h4, color: Colors.textPrimary, marginBottom: Spacing.sm },
  suggestionsSection: { marginBottom: Spacing.base },
  notFound: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  notFoundText: { ...Typography.h3, color: Colors.textSecondary, marginBottom: Spacing.base },
  back: { ...Typography.body, color: Colors.primary },
});
