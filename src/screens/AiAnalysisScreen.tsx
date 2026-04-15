import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useExpenseStore } from '@/store/useExpenseStore';
import { useAiStore } from '@/store/useAiStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { AiSuggestionCard } from '@/components/ai/AiSuggestionCard';
import { AiStreamText } from '@/components/ai/AiStreamText';
import { SavingsAccumulator } from '@/components/ai/SavingsAccumulator';
import { runAiAnalysis } from '@/services/claudeService';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing, Radius, Shadow } from '@/styles/spacing';

export function AiAnalysisScreen() {
  const router = useRouter();
  const subscriptions = useExpenseStore(s => s.subscriptions);
  const assets = useExpenseStore(s => s.assets);
  const snapshots = useExpenseStore(s => s.snapshots);
  const status = useAiStore(s => s.status);
  const streamingText = useAiStore(s => s.streamingText);
  const reports = useAiStore(s => s.reports);
  const lastAnalyzedAt = useAiStore(s => s.lastAnalyzedAt);
  const adoptSuggestion = useAiStore(s => s.adoptSuggestion);
  const reset = useAiStore(s => s.reset);
  const defaultCurrency = useSettingsStore(s => s.defaultCurrency);
  const aiCooldownSeconds = useSettingsStore(s => s.aiCooldownSeconds);

  const latestReport = reports[0] ?? null;
  const isLoading = status === 'loading' || status === 'streaming';

  const allSuggestions = useMemo(() => reports.flatMap(r => r.suggestions), [reports]);
  const adoptedCount = useMemo(() => allSuggestions.filter(s => s.isAdopted).length, [allSuggestions]);
  const adoptedSavings = useMemo(
    () => allSuggestions.filter(s => s.isAdopted).reduce((sum, s) => sum + s.potentialDailySaving, 0),
    [allSuggestions],
  );

  const canAnalyze = !lastAnalyzedAt || Date.now() - lastAnalyzedAt > aiCooldownSeconds * 1000;

  const handleAnalyze = async () => {
    if (!canAnalyze) return;
    await runAiAnalysis(snapshots, subscriptions, assets, defaultCurrency);
  };

  const getExpenseName = (id: string) => {
    return subscriptions.find(s => s.id === id)?.name ?? assets.find(a => a.id === id)?.name ?? id;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>← 返回</Text>
        </TouchableOpacity>
        <Text style={styles.title}>AI 费用分析</Text>
        <View style={{ width: 48 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SavingsAccumulator
          totalDailySaving={adoptedSavings}
          adoptedCount={adoptedCount}
          currency={defaultCurrency}
        />

        {/* 分析按钮 */}
        <TouchableOpacity
          style={[styles.analyzeBtn, isLoading && styles.analyzeBtnDisabled]}
          onPress={handleAnalyze}
          disabled={isLoading || !canAnalyze}
          activeOpacity={0.8}
        >
          {isLoading ? (
            <>
              <ActivityIndicator color={Colors.textInverse} size="small" />
              <Text style={styles.analyzeBtnText}>分析中...</Text>
            </>
          ) : (
            <Text style={styles.analyzeBtnText}>✨ 开始 AI 分析</Text>
          )}
        </TouchableOpacity>

        {!canAnalyze && !isLoading && (
          <Text style={styles.cooldownHint}>请等待 {aiCooldownSeconds} 秒后再次分析</Text>
        )}

        {/* 流式输出区域 */}
        {(status === 'streaming' || status === 'loading') && (
          <View style={styles.streamBox}>
            <Text style={styles.streamTitle}>🤖 Claude 正在分析...</Text>
            <AiStreamText text={streamingText} isStreaming={status === 'streaming'} />
          </View>
        )}

        {/* 错误提示 */}
        {status === 'error' && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>⚠️ 分析失败，请检查 API Key 配置后重试</Text>
            <TouchableOpacity onPress={reset}>
              <Text style={styles.retryText}>重试</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 最新报告 */}
        {latestReport && status !== 'streaming' && status !== 'loading' && (
          <>
            <View style={styles.reportCard}>
              <Text style={styles.reportTitle}>📊 分析摘要</Text>
              <Text style={styles.reportSummary}>{latestReport.summary}</Text>
              {latestReport.benchmarkComparison ? (
                <Text style={styles.benchmarkText}>📈 {latestReport.benchmarkComparison}</Text>
              ) : null}
              <Text style={styles.reportMeta}>
                模型：{latestReport.model} · {latestReport.inputTokens + latestReport.outputTokens} tokens
              </Text>
            </View>

            <Text style={styles.suggestionsTitle}>优化建议（{latestReport.suggestions.length}）</Text>
            {latestReport.suggestions.map(s => (
              <AiSuggestionCard
                key={s.id}
                suggestion={s}
                expenseName={getExpenseName(s.targetExpenseId)}
                currency={defaultCurrency}
                onAdopt={() => adoptSuggestion(s.id)}
              />
            ))}
          </>
        )}

        {!latestReport && status === 'idle' && (
          <View style={styles.emptyHint}>
            <Text style={styles.emptyIcon}>🤖</Text>
            <Text style={styles.emptyTitle}>让 AI 分析你的开销</Text>
            <Text style={styles.emptyDesc}>
              Claude 会分析你的订阅和资产，找出可以替换、降级或取消的项目，帮你节省每日固定开销。
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.base, paddingTop: Spacing.lg },
  back: { ...Typography.body, color: Colors.primary },
  title: { ...Typography.h3, color: Colors.textPrimary },
  content: { padding: Spacing.base, paddingBottom: Spacing.xxl },
  analyzeBtn: { backgroundColor: Colors.primary, borderRadius: Radius.lg, padding: Spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, marginBottom: Spacing.base, ...Shadow.md },
  analyzeBtnDisabled: { opacity: 0.6 },
  analyzeBtnText: { ...Typography.button, color: Colors.textInverse, fontSize: 16 },
  cooldownHint: { ...Typography.caption, color: Colors.textTertiary, textAlign: 'center', marginBottom: Spacing.base },
  streamBox: { backgroundColor: Colors.surface, borderRadius: Radius.lg, marginBottom: Spacing.base, ...Shadow.sm, overflow: 'hidden' },
  streamTitle: { ...Typography.label, color: Colors.primary, padding: Spacing.base, paddingBottom: 0 },
  errorBox: { backgroundColor: Colors.dangerLight, borderRadius: Radius.lg, padding: Spacing.base, marginBottom: Spacing.base, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  errorText: { ...Typography.bodySmall, color: Colors.danger, flex: 1 },
  retryText: { ...Typography.label, color: Colors.danger },
  reportCard: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.base, marginBottom: Spacing.base, ...Shadow.sm },
  reportTitle: { ...Typography.h4, color: Colors.textPrimary, marginBottom: Spacing.sm },
  reportSummary: { ...Typography.body, color: Colors.textSecondary, marginBottom: Spacing.sm },
  benchmarkText: { ...Typography.bodySmall, color: Colors.info, backgroundColor: Colors.infoLight, borderRadius: Radius.sm, padding: Spacing.sm, marginBottom: Spacing.sm },
  reportMeta: { ...Typography.caption, color: Colors.textTertiary },
  suggestionsTitle: { ...Typography.h4, color: Colors.textPrimary, marginBottom: Spacing.sm },
  emptyHint: { alignItems: 'center', padding: Spacing.xl },
  emptyIcon: { fontSize: 64, marginBottom: Spacing.base },
  emptyTitle: { ...Typography.h3, color: Colors.textPrimary, marginBottom: Spacing.sm },
  emptyDesc: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center' },
});
