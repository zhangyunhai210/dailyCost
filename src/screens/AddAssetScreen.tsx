import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useExpenseStore } from '@/store/useExpenseStore';
import { useCategoryStore } from '@/store/useCategoryStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { CategoryPicker } from '@/components/expense/CategoryPicker';
import { DailyCostBadge } from '@/components/expense/DailyCostBadge';
import { assetDailyCost } from '@/utils/costMath';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing, Radius, Shadow } from '@/styles/spacing';

export function AddAssetScreen() {
  const router = useRouter();
  const { addAsset } = useExpenseStore();
  const categories = useCategoryStore(s => s.categories);
  const defaultCurrency = useSettingsStore(s => s.defaultCurrency);

  const [name, setName] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [currency, setCurrency] = useState(defaultCurrency);
  const [usageYears, setUsageYears] = useState('3');
  const [residualValue, setResidualValue] = useState('0');
  const [categoryId, setCategoryId] = useState(categories.find(c => c.id === 'cat_hardware')?.id ?? categories[0]?.id ?? '');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const parsedTotal = parseFloat(totalAmount) || 0;
  const parsedYears = parseFloat(usageYears) || 1;
  const parsedResidual = parseFloat(residualValue) || 0;
  const dailyCost = parsedTotal > 0 ? assetDailyCost(parsedTotal, parsedYears, parsedResidual) : 0;

  const handleSave = async () => {
    if (!name.trim()) { Alert.alert('提示', '请输入资产名称'); return; }
    if (parsedTotal <= 0) { Alert.alert('提示', '请输入有效金额'); return; }
    if (parsedYears <= 0) { Alert.alert('提示', '使用年限必须大于0'); return; }

    setSaving(true);
    const now = Date.now();
    await addAsset({
      id: `asset_${now}_${Math.random().toString(36).slice(2, 7)}`,
      type: 'asset',
      name: name.trim(),
      categoryId,
      totalAmount: parsedTotal,
      currency,
      purchaseDate: now,
      usageYears: parsedYears,
      depreciationMethod: 'straight_line',
      residualValue: parsedResidual,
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
          <Text style={styles.title}>添加资产</Text>
          <TouchableOpacity onPress={handleSave} disabled={saving}>
            <Text style={[styles.save, saving && styles.saveDisabled]}>保存</Text>
          </TouchableOpacity>
        </View>

        {dailyCost > 0 && (
          <View style={styles.previewBox}>
            <Text style={styles.previewLabel}>每日摊销预览</Text>
            <DailyCostBadge dailyCost={dailyCost} currency={defaultCurrency} size="lg" />
            <Text style={styles.formula}>
              ({parsedTotal} - {parsedResidual}) ÷ ({parsedYears} × 365.25)
            </Text>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.label}>资产名称 *</Text>
          <TextInput
            style={styles.input}
            placeholder="如：iPhone 15 Pro、MacBook..."
            placeholderTextColor={Colors.textTertiary}
            value={name}
            onChangeText={setName}
            maxLength={50}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>购买总价 *</Text>
          <View style={styles.amountRow}>
            <TextInput
              style={[styles.input, styles.amountInput]}
              placeholder="0.00"
              placeholderTextColor={Colors.textTertiary}
              value={totalAmount}
              onChangeText={setTotalAmount}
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

        <View style={styles.row}>
          <View style={[styles.section, styles.flex]}>
            <Text style={styles.label}>使用年限 *</Text>
            <TextInput
              style={styles.input}
              placeholder="3"
              placeholderTextColor={Colors.textTertiary}
              value={usageYears}
              onChangeText={setUsageYears}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={[styles.section, styles.flex]}>
            <Text style={styles.label}>残值</Text>
            <TextInput
              style={styles.input}
              placeholder="0"
              placeholderTextColor={Colors.textTertiary}
              value={residualValue}
              onChangeText={setResidualValue}
              keyboardType="decimal-pad"
            />
          </View>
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
  formula: { ...Typography.caption, color: Colors.primary, opacity: 0.7, marginTop: Spacing.xs },
  section: { marginBottom: Spacing.lg },
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: Spacing.sm },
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
