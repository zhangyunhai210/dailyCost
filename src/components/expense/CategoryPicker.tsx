import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import type { Category } from '@/domain/category';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing, Radius } from '@/styles/spacing';

interface Props {
  categories: Category[];
  value: string;
  onChange: (id: string) => void;
}

export function CategoryPicker({ categories, value, onChange }: Props) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {categories.map(cat => (
        <TouchableOpacity
          key={cat.id}
          style={[styles.item, value === cat.id && styles.selected, { borderColor: value === cat.id ? cat.color : 'transparent' }]}
          onPress={() => onChange(cat.id)}
          activeOpacity={0.7}
        >
          <Text style={styles.icon}>{cat.icon}</Text>
          <Text style={[styles.name, value === cat.id && { color: cat.color }]}>{cat.name}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: Spacing.sm, paddingVertical: Spacing.xs },
  item: {
    alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    borderRadius: Radius.md, backgroundColor: Colors.borderLight,
    borderWidth: 1.5,
  },
  selected: { backgroundColor: Colors.primaryLight },
  icon: { fontSize: 20, marginBottom: 2 },
  name: { ...Typography.caption, color: Colors.textSecondary },
});
