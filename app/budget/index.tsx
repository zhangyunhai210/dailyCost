import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useBudgetStore } from '@/store/useBudgetStore';
import { useCategoryStore } from '@/store/useCategoryStore';
import { useExpenseStore } from '@/store/useExpenseStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { BudgetProgressBar } from '@/components/dashboard/BudgetProgressBar';
import { ConfirmSheet } from '@/components/common/ConfirmSheet';
import { computeDailyCostByCategory } from '@/services/costCalculator';
import type { Budget } from '@/domain/budget';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing, Radius, Shadow } from '@/styles/spacing';

export default function BudgetScreen() {
  const router = useRouter();
  const { budgets, addBudget, removeBudget, computeStatuses } = useBudgetStore();
  const categories = useCategoryStore(s => s.categories);
  const { subscriptions, assets, snapshots } = useExpenseStore();
  const defaultCurrency = useSettingsStore(s => s.defaultCurrency);

  const [showAdd, setShowAdd] = useState(false);
  const [newAmount, setNewAmount] = useState('');
  const [newCategoryId, setNewCategoryId] = useState<string | null>(null);
  const [newPeriod, setNewPeriod] = useState<'monthly' | 'yearly'>('monthly');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const dailyCostByCategory = computeDailyCostByCategory(snapshots, subscriptions, assets);
  const statuses = computeStatuses(dailyCostByCategory);

  const handleAdd = async () => {
    const amount = parseFloat(newAmount);
    if (!amount || amount <= 0) { Alert.alert('提示', '请输入有效金额'); return; }
    const now = Date.now();
    const budget: Budget = {
      id: `budget_${now}`,
      categoryId: newCategoryId,
      amount,
      currency: defaultCurrency,
      period: newPeriod,
      alertThreshold: 0.8,
      isEnabled: true,
      createdAt: now,
    };
    await addBudget(budget);
    setShowAdd(false);
    setNewAmount('');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>← 返回</Text>
        </TouchableOpacity>
        <Text style={styles.title}>预算管理</Text>
        <TouchableOpacity onPress={() => setShowAdd(true)}>
          <Text style={styles.addBtn}>+ 添加</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {statuses.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>💰</Text>
            <Text style={styles.emptyTitle}>暂无预算</Text>
            <Text style={styles.emptyDesc}>设置月度或年度预算，超支时及时预警</Text>
          </View>
        ) : (
          <View style={styles.card}>
            {statuses.map(status => {
              const cat = categories.find(c => c.id === status.categoryId);
              return (
                <View key={status.budgetId} style={styles.budgetRow}>
                  <View style={styles.budgetInfo}>
                    <BudgetProgressBar
                      status={status}
                      categoryName={cat?.name ?? '总预算'}
                      categoryIcon={cat?.icon ?? '💰'}
                      currency={defaultCurrency}
                    />
                  </View>
                  <TouchableOpacity onPress={() => setDeleteId(status.budgetId)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Text style={styles.deleteIcon}>🗑</Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}

        {showAdd && (
          <View style={styles.addForm}>
            <Text style={styles.formTitle}>新增预算</Text>
            <Text style={styles.label}>金额</Text>
            <TextInput
              style={styles.input}
              placeholder="如：500"
              placeholderTextColor={Colors.textTertiary}
              value={newAmount}
              onChangeText={setNewAmount}
              keyboardType="decimal-pad"
            />
            <Text style={styles.label}>周期</Text>
            <View style={styles.periodRow}>
              {(['monthly', 'yearly'] as const).map(p => (
                <TouchableOpacity
                  key={p}
                  style={[styles.periodOption, newPeriod === p && styles.periodSelected]}
                  onPress={() => setNewPeriod(p)}
                >
                  <Text style={[styles.periodText, newPeriod === p && styles.periodTextSelected]}>
                    {p === 'monthly' ? '月度' : '年度'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.formActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowAdd(false)}>
                <Text style={styles.cancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAdd}>
                <Text style={styles.saveText}>保存</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      <ConfirmSheet
        visible={deleteId !== null}
        title="删除预算"
        message="确认删除这个预算？"
        confirmLabel="删除"
        destructive
        onConfirm={async () => { if (deleteId) { await removeBudget(deleteId); setDeleteId(null); } }}
        onCancel={() => setDeleteId(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.base, paddingTop: Spacing.lg },
  back: { ...Typography.body, color: Colors.primary },
  title: { ...Typography.h3, color: Colors.textPrimary },
  addBtn: { ...Typography.label, color: Colors.primary },
  content: { padding: Spacing.base, paddingBottom: Spacing.xxl },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.base, ...Shadow.sm },
  budgetRow: { flexDirection: 'row', alignItems: 'flex-start' },
  budgetInfo: { flex: 1 },
  deleteIcon: { fontSize: 16, opacity: 0.5, marginTop: Spacing.sm, marginLeft: Spacing.sm },
  empty: { alignItems: 'center', padding: Spacing.xl },
  emptyIcon: { fontSize: 48, marginBottom: Spacing.base },
  emptyTitle: { ...Typography.h3, color: Colors.textPrimary, marginBottom: Spacing.xs },
  emptyDesc: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center' },
  addForm: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.base, marginTop: Spacing.base, ...Shadow.sm },
  formTitle: { ...Typography.h4, color: Colors.textPrimary, marginBottom: Spacing.md },
  label: { ...Typography.label, color: Colors.textSecondary, marginBottom: Spacing.xs },
  input: { backgroundColor: Colors.borderLight, borderRadius: Radius.md, padding: Spacing.md, ...Typography.body, color: Colors.textPrimary, marginBottom: Spacing.md },
  periodRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md },
  periodOption: { flex: 1, alignItems: 'center', paddingVertical: Spacing.sm, borderRadius: Radius.md, backgroundColor: Colors.borderLight, borderWidth: 1.5, borderColor: 'transparent' },
  periodSelected: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  periodText: { ...Typography.label, color: Colors.textSecondary },
  periodTextSelected: { color: Colors.primary, fontWeight: '700' },
  formActions: { flexDirection: 'row', gap: Spacing.sm },
  cancelBtn: { flex: 1, alignItems: 'center', paddingVertical: Spacing.sm, borderRadius: Radius.md, backgroundColor: Colors.borderLight },
  saveBtn: { flex: 1, alignItems: 'center', paddingVertical: Spacing.sm, borderRadius: Radius.md, backgroundColor: Colors.primary },
  cancelText: { ...Typography.button, color: Colors.textSecondary },
  saveText: { ...Typography.button, color: Colors.textInverse },
});
