import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useExpenseStore } from '@/store/useExpenseStore';
import { useCategoryStore } from '@/store/useCategoryStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { BillingCyclePicker } from '@/components/expense/BillingCyclePicker';
import { CategoryPicker } from '@/components/expense/CategoryPicker';
import { DailyCostBadge } from '@/components/expense/DailyCostBadge';
import type { BillingCycle } from '@/domain/expense';
import { subscriptionDailyCost } from '@/utils/costMath';
import { calcNextRenewalDate } from '@/utils/dateUtils';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing, Radius, Shadow } from '@/styles/spacing';

export function AddSubscriptionScreen() {
  const router = useRouter();
  const { addSubscription } = useExpenseStore();
  const categories = useCategoryStore(s => s.categories);
  const defaultCurrency = useSettingsStore(s => s.defaultCurrency);

  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState(defaultCurrency);
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 'cat_entertainment');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const parsedAmount = parseFloat(amount) || 0;
  const dailyCost = parsedAmount > 0 ? subscriptionDailyCost(parsedAmount, cycle) : 0;

  const handleSave = async () => {
    if (!name.trim()) { Alert.alert('提示', '请输入订阅名称'); return; }
    if (parsedAmount <= 0) { Alert.alert('提示', '请输入有效金额'); return; }

    setSaving(true);
    const now = Date.now();
    await addSubscription({
      id: `sub_${now}_${Math.random().toString(36).slice(2, 7)}`,
      type: 'subscription',
      name: name.trim(),
      categoryId,
      amount: parsedAmount,
      currency,
      billingCycle: cycle,
      startDate: now,
      nextRenewalDate: calcNextRenewalDate(now, cycle),
      isActive: true,
      tags: [],
      notes: notes.trim(),
      createdAt: now,
      updatedAt: now,
    });
    setSaving(false);
    router.back();
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.cancel}>取消</Text>
          </TouchableOpacity>
          <Text style={styles.title}>添加订阅</Text>
          <TouchableOpacity onPress={handleSave} disabled={saving}>
            <Text style={[styles.save, saving && styles.saveDisabled]}>保存</Text>
          </TouchableOpacity>
        </View>

        {dailyCost > 0 && (
          <View style={styles.previewBox}>
            <Text style={styles.previewLabel}>每日成本预览</Text>
            <DailyCostBadge dailyCost={dailyCost} currency={defaultCurrency} size="lg" />
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.label}>订阅名称 *</Text>
          <TextInput
            style={styles.input}
            placeholder="如：Netflix、Spotify..."
            placeholderTextColor={Colors.textTertiary}
            value={name}
            onChangeText={setName}
            maxLength={50}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>金额 *</Text>
          <View style={styles.amountRow}>
            <TextInput
              style={[styles.input, styles.amountInput]}
              placeholder="0.00"
              placeholderTextColor={Colors.textTertiary}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
            />
            <View style={styles.currencyPicker}>
              {['CNY', 'USD', 'EUR'].map(c => (
                <TouchableOpacity
                  key={c}
                  style={[styles.currencyOption, currency === c && styles.currencySelected]}
                  onPress={() => setCurrency(c)}
                >
                  <Text style={[styles.currencyText, currency === c && styles.currencySelectedText]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>账单周期 *</Text>
          <BillingCyclePicker value={cycle} onChange={setCycle} />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>分类</Text>
          <CategoryPicker categories={categories} value={categoryId} onChange={setCategoryId} />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>备注</Text>
          <TextInput
            style={[styles.input, styles.notesInput]}
            placeholder="可选备注..."
            placeholderTextColor={Colors.textTertiary}
            value={notes}
            onChangeText={setNotes}
            multiline
            maxLength={200}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.base, paddingBottom: Spacing.xxl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.lg },
  cancel: { ...Typography.body, color: Colors.textSecondary },
  title: { ...Typography.h3, color: Colors.textPrimary },
  save: { ...Typography.body, color: Colors.primary, fontWeight: '700' },
  saveDisabled: { opacity: 0.4 },
  previewBox: { backgroundColor: Colors.primaryLight, borderRadius: Radius.lg, padding: Spacing.base, alignItems: 'center', marginBottom: Spacing.lg, ...Shadow.sm },
  previewLabel: { ...Typography.caption, color: Colors.primary, marginBottom: Spacing.xs },
  section: { marginBottom: Spacing.lg },
  label: { ...Typography.label, color: Colors.textSecondary, marginBottom: Spacing.xs },
  input: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.md, ...Typography.body, color: Colors.textPrimary, borderWidth: 1, borderColor: Colors.border },
  amountRow: { flexDirection: 'row', gap: Spacing.sm },
  amountInput: { flex: 1 },
  currencyPicker: { flexDirection: 'row', gap: 4 },
  currencyOption: { paddingHorizontal: Spacing.sm, paddingVertical: Spacing.sm, borderRadius: Radius.sm, backgroundColor: Colors.borderLight, borderWidth: 1.5, borderColor: 'transparent' },
  currencySelected: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  currencyText: { ...Typography.label, color: Colors.textSecondary },
  currencySelectedText: { color: Colors.primary },
  notesInput: { height: 80, textAlignVertical: 'top' },
});
