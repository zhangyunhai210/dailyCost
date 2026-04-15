import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useExpenseStore } from '@/store/useExpenseStore';
import { exportToCsv } from '@/services/exportService';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing, Radius, Shadow } from '@/styles/spacing';

export default function ExportScreen() {
  const router = useRouter();
  const { subscriptions, assets, snapshots } = useExpenseStore();
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportToCsv(subscriptions, assets, snapshots);
    } catch {
      Alert.alert('导出失败', '请稍后重试');
    } finally {
      setExporting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>← 返回</Text>
        </TouchableOpacity>
        <Text style={styles.title}>导出数据</Text>
        <View style={{ width: 48 }} />
      </View>

      <View style={styles.content}>
        <View style={styles.card}>
          <Text style={styles.icon}>📊</Text>
          <Text style={styles.cardTitle}>导出 CSV 报告</Text>
          <Text style={styles.cardDesc}>
            包含 {subscriptions.length} 条订阅和 {assets.length} 条资产数据，
            以 CSV 格式导出，可在 Excel 或 Numbers 中打开。
          </Text>
          <TouchableOpacity style={styles.exportBtn} onPress={handleExport} disabled={exporting} activeOpacity={0.8}>
            {exporting ? (
              <ActivityIndicator color={Colors.textInverse} size="small" />
            ) : (
              <Text style={styles.exportBtnText}>📤 导出 CSV</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.base, paddingTop: Spacing.lg },
  back: { ...Typography.body, color: Colors.primary },
  title: { ...Typography.h3, color: Colors.textPrimary },
  content: { flex: 1, padding: Spacing.base, justifyContent: 'center' },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.xl, alignItems: 'center', ...Shadow.md },
  icon: { fontSize: 48, marginBottom: Spacing.base },
  cardTitle: { ...Typography.h3, color: Colors.textPrimary, marginBottom: Spacing.sm },
  cardDesc: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center', marginBottom: Spacing.lg },
  exportBtn: { backgroundColor: Colors.primary, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md, borderRadius: Radius.full, minWidth: 160, alignItems: 'center' },
  exportBtnText: { ...Typography.button, color: Colors.textInverse },
});
