import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { useExpenseStore } from '@/store/useExpenseStore';
import { useCategoryStore } from '@/store/useCategoryStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { ExpenseCard } from '@/components/expense/ExpenseCard';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmSheet } from '@/components/common/ConfirmSheet';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing, Radius } from '@/styles/spacing';

export function SubscriptionsScreen() {
  const router = useRouter();
  const { subscriptions, snapshots, removeSubscription } = useExpenseStore();
  const categories = useCategoryStore(s => s.categories);
  const defaultCurrency = useSettingsStore(s => s.defaultCurrency);
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const snapshotMap = useMemo(() => new Map(snapshots.map(s => [s.expenseId, s.dailyCost])), [snapshots]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return subscriptions.filter(s => s.name.toLowerCase().includes(q));
  }, [subscriptions, search]);

  const handleDelete = async () => {
    if (deleteId) {
      await removeSubscription(deleteId);
      setDeleteId(null);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>订阅费用</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/expense/add-subscription')} activeOpacity={0.8}>
          <Text style={styles.addBtnText}>+ 添加</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="搜索订阅..."
          placeholderTextColor={Colors.textTertiary}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const cat = categories.find(c => c.id === item.categoryId);
          return (
            <ExpenseCard
              expense={item}
              dailyCost={snapshotMap.get(item.id) ?? 0}
              defaultCurrency={defaultCurrency}
              categoryName={cat?.name}
              categoryIcon={cat?.icon}
              categoryColor={cat?.color}
              onPress={() => router.push(`/expense/${item.id}`)}
              onDelete={() => setDeleteId(item.id)}
            />
          );
        }}
        ListEmptyComponent={
          <EmptyState
            icon="📋"
            title="暂无订阅"
            description="添加 Netflix、Spotify 等订阅服务，自动计算每日成本"
            actionLabel="添加第一个订阅"
            onAction={() => router.push('/expense/add-subscription')}
          />
        }
      />

      <ConfirmSheet
        visible={deleteId !== null}
        title="删除订阅"
        message="确认删除这个订阅？此操作不可撤销。"
        confirmLabel="删除"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.base, paddingBottom: Spacing.sm },
  title: { ...Typography.h2, color: Colors.textPrimary },
  addBtn: { backgroundColor: Colors.primary, paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, borderRadius: Radius.full },
  addBtnText: { ...Typography.label, color: Colors.textInverse },
  searchBox: { flexDirection: 'row', alignItems: 'center', margin: Spacing.base, marginTop: 0, backgroundColor: Colors.surface, borderRadius: Radius.md, paddingHorizontal: Spacing.sm },
  searchIcon: { fontSize: 14, marginRight: Spacing.xs },
  searchInput: { flex: 1, ...Typography.body, color: Colors.textPrimary, paddingVertical: Spacing.sm },
  list: { padding: Spacing.base, paddingTop: 0 },
});
