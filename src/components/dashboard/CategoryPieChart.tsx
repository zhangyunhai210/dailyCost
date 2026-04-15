import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing, Radius } from '@/styles/spacing';
import type { CategoryCostBreakdown } from '@/services/costCalculator';

interface Props {
  data: CategoryCostBreakdown[];
  categoryNames: Record<string, string>;
  categoryIcons: Record<string, string>;
  size?: number;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export function CategoryPieChart({ data, categoryNames, categoryIcons, size = 160 }: Props) {
  if (data.length === 0) {
    return (
      <View style={[styles.container, { width: size, height: size }]}>
        <Circle cx={size / 2} cy={size / 2} r={size / 2 - 8} fill={Colors.border} />
      </View>
    );
  }

  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 8;
  const innerR = r * 0.55;

  let startAngle = 0;
  const slices = data.slice(0, 8).map((item, i) => {
    const angle = item.percentage * 360;
    const path = angle >= 360
      ? `M ${cx} ${cy} m -${r} 0 a ${r} ${r} 0 1 0 ${r * 2} 0 a ${r} ${r} 0 1 0 -${r * 2} 0`
      : describeArc(cx, cy, r, startAngle, startAngle + angle);
    const color = Colors.chartPalette[i % Colors.chartPalette.length];
    startAngle += angle;
    return { path, color, ...item };
  });

  return (
    <View style={styles.wrapper}>
      <View>
        <Svg width={size} height={size}>
          {slices.map((s, i) => <Path key={i} d={s.path} fill={s.color} />)}
          <Circle cx={cx} cy={cy} r={innerR} fill={Colors.surface} />
        </Svg>
        <View style={[styles.center, { width: size, height: size }]}>
          <Text style={styles.centerLabel}>分类</Text>
        </View>
      </View>

      <View style={styles.legend}>
        {slices.map((s, i) => (
          <View key={i} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: s.color }]} />
            <Text style={styles.legendIcon}>{categoryIcons[s.categoryId] ?? '📦'}</Text>
            <Text style={styles.legendName} numberOfLines={1}>
              {categoryNames[s.categoryId] ?? s.categoryId}
            </Text>
            <Text style={styles.legendPct}>{(s.percentage * 100).toFixed(0)}%</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg },
  container: { alignItems: 'center', justifyContent: 'center' },
  center: { position: 'absolute', top: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  centerLabel: { ...Typography.caption, color: Colors.textTertiary },
  legend: { flex: 1, gap: Spacing.xs },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendIcon: { fontSize: 13 },
  legendName: { ...Typography.bodySmall, color: Colors.textSecondary, flex: 1 },
  legendPct: { ...Typography.label, color: Colors.textPrimary },
});
