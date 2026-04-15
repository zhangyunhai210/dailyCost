import React, { useMemo } from 'react';
import { View, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useExpenseStore } from '@/store/useExpenseStore';
import { useCategoryStore } from '@/store/useCategoryStore';
import { useBudgetStore } from '@/store/useBudgetStore';
import { useAiStore } from '@/store/useAiStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { DailySummaryCard } from '@/components/dashboard/DailySummaryCard';
import { CategoryPieChart } from '@/components/dashboard/CategoryPieChart';
import { BudgetProgressBar } from '@/components/dashboard/BudgetProgressBar';
import { RenewalTimeline } from '@/components/dashboard/RenewalTimeline';
import { SavingsAccumulator } from '@/components/ai/SavingsAccumulator';
import { computeCategoryBreakdown, computeDailyCostByCategory } from '@/services/costCalculator';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing, Radius, Shadow } from '@/styles/spacing';

export function DashboardScreen() {
  const router = useRouter();
  const subscriptions = useExpenseStore(s => s.subscriptions);
  const assets = useExpenseStore(s => s.assets);
  const snapshots = useExpenseStore(s => s.snapshots);
  const categories = useCategoryStore(s => s.categories);
  const budgets = useBudgetStore(s => s.budgets);
  const computeStatuses = useBudgetStore(s => s.computeStatuses);
  const aiReports = useAiStore(s => s.reports);
  const defaultCurrency = useSettingsStore(s => s.defaultCurrency);

  const totalDailyCost = useMemo(
    () => snapshots.reduce((sum, s) => sum + s.dailyCost, 0),
    [snapshots],
  );

  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(snapshots, subscriptions, assets),
    [snapshots, subscriptions, assets],
  );

  const dailyCostByCategory = useMemo(
    () => computeDailyCostByCategory(snapshots, subscriptions, assets),
    [snapshots, subscriptions, assets],
  );

  const budgetStatuses = useMemo(
    () => computeStatuses(dailyCostByCategory),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [budgets, dailyCostByCategory],
  );

  const categoryNames = useMemo(
    () => Object.fromEntries(categories.map(c => [c.id, c.name])),
    [categories],
  );
  const categoryIcons = useMemo(
    () => Object.fromEntries(categories.map(c => [c.id, c.icon])),
    [categories],
  );

  const allSuggestions = useMemo(() => aiReports.flatMap(r => r.suggestions), [aiReports]);
  const adoptedCount = useMemo(() => allSuggestions.filter(s => s.isAdopted).length, [allSuggestions]);
  const adoptedSavings = useMemo(
    () => allSuggestions.filter(s => s.isAdopted).reduce((sum, s) => sum + s.potentialDailySaving, 0),
    [allSuggestions],
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>DailyCost</Text>
        <TouchableOpacity style={styles.aiBtn} onPress={() => router.push('/ai/analysis')} activeOpacity={0.8}>
          <Text style={styles.aiBtnText}>✨ AI 分析</Text>
        </TouchableOpacity>
      </View>

      <DailySummaryCard
        totalDailyCost={totalDailyCost}
        currency={defaultCurrency}
        subscriptionCount={subscriptions.filter(s => s.isActive).length}
        assetCount={assets.filter(a => a.isActive).length}
      />

      <SavingsAccumulator
        totalDailySaving={adoptedSavings}
        adoptedCount={adoptedCount}
        currency={defaultCurrency}
      />

      {categoryBreakdown.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>分类占比</Text>
          <View style={styles.card}>
            <CategoryPieChart
              data={categoryBreakdown}
              categoryNames={categoryNames}
              categoryIcons={categoryIcons}
            />
          </View>
        </View>
      )}

      {budgetStatuses.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>预算状态</Text>
            <TouchableOpacity onPress={() => router.push('/budget')}>
              <Text style={styles.sectionLink}>管理</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.card}>
            {budgetStatuses.map(status => {
              const cat = categories.find(c => c.id === status.categoryId);
              return (
                <BudgetProgressBar
                  key={status.budgetId}
                  status={status}
                  categoryName={cat?.name}
                  categoryIcon={cat?.icon}
                  currency={defaultCurrency}
                />
              );
            })}
          </View>
        </View>
      )}

      <RenewalTimeline
        subscriptions={subscriptions}
        onPress={id => router.push(`/expense/${id}`)}
      />

      <View style={styles.quickActions}>
        <TouchableOpacity style={styles.quickBtn} onPress={() => router.push('/expense/add-subscription')} activeOpacity={0.8}>
          <Text style={styles.quickBtnIcon}>+</Text>
          <Text style={styles.quickBtnText}>添加订阅</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.quickBtn, styles.quickBtnSecondary]} onPress={() => router.push('/expense/add-asset')} activeOpacity={0.8}>
          <Text style={styles.quickBtnIcon}>+</Text>
          <Text style={[styles.quickBtnText, styles.quickBtnTextSecondary]}>添加资产</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.base, paddingBottom: Spacing.xxl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.base },
  headerTitle: { ...Typography.h2, color: Colors.textPrimary },
  aiBtn: { backgroundColor: Colors.primaryLight, paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, borderRadius: Radius.full },
  aiBtnText: { ...Typography.label, color: Colors.primary },
  section: { marginTop: Spacing.lg },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  sectionTitle: { ...Typography.h3, color: Colors.textPrimary, marginBottom: Spacing.sm },
  sectionLink: { ...Typography.label, color: Colors.primary },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.base, ...Shadow.sm },
  quickActions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.lg },
  quickBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.xs, backgroundColor: Colors.primary, paddingVertical: Spacing.md, borderRadius: Radius.lg },
  quickBtnSecondary: { backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.primary },
  quickBtnIcon: { ...Typography.h3, color: Colors.textInverse },
  quickBtnText: { ...Typography.button, color: Colors.textInverse },
  quickBtnTextSecondary: { color: Colors.primary },
});
