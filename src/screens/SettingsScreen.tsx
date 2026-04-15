import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useCurrencyStore } from '@/store/useCurrencyStore';
import { useExpenseStore } from '@/store/useExpenseStore';
import { exportToCsv } from '@/services/exportService';
import { scheduleAllRenewalReminders, requestNotificationPermission } from '@/services/notificationService';
import { SUPPORTED_CURRENCIES } from '@/domain/currency';
import { AI_PROVIDERS, AI_PROVIDER_CONFIGS, type AiProvider } from '@/config/aiProviders';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';
import { Spacing, Radius, Shadow } from '@/styles/spacing';

export function SettingsScreen() {
  const {
    defaultCurrency, setDefaultCurrency,
    renewalReminderDays, setRenewalReminderDays,
    notificationsEnabled, setNotificationsEnabled,
    aiProvider, aiModel, aiApiKey, aiBaseUrl,
    setAiProvider, setAiModel, setAiApiKey, setAiBaseUrl,
  } = useSettingsStore();
  const setCurrencyDefault = useCurrencyStore(s => s.setDefaultCurrency);
  const { subscriptions, assets, snapshots } = useExpenseStore();

  const [apiKeyDraft, setApiKeyDraft] = useState(aiApiKey);
  const [baseUrlDraft, setBaseUrlDraft] = useState(aiBaseUrl);
  const [modelDraft, setModelDraft] = useState(aiModel);
  const [showApiKey, setShowApiKey] = useState(false);
  const [customModelInput, setCustomModelInput] = useState('');

  const currentConfig = AI_PROVIDER_CONFIGS[aiProvider];
  const isCustomModel = !currentConfig.modelPresets.includes(modelDraft);

  const handleCurrencyChange = (code: string) => {
    setDefaultCurrency(code);
    setCurrencyDefault(code);
  };

  const handleNotificationToggle = async (enabled: boolean) => {
    if (enabled) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        Alert.alert('权限不足', '请在系统设置中开启通知权限');
        return;
      }
      await scheduleAllRenewalReminders(subscriptions, renewalReminderDays);
    }
    setNotificationsEnabled(enabled);
  };

  const handleExport = async () => {
    try {
      await exportToCsv(subscriptions, assets, snapshots);
    } catch {
      Alert.alert('导出失败', '请稍后重试');
    }
  };

  const handleProviderChange = (provider: AiProvider) => {
    setAiProvider(provider);
    const config = AI_PROVIDER_CONFIGS[provider];
    setModelDraft(config.defaultModel);
    setBaseUrlDraft(config.defaultBaseUrl);
    setApiKeyDraft('');
  };

  const handleModelSelect = (model: string) => {
    if (model === '__custom__') {
      setModelDraft(customModelInput || '');
    } else {
      setModelDraft(model);
    }
  };

  const handleSaveAiConfig = () => {
    const trimmedKey = apiKeyDraft.trim();
    const trimmedUrl = baseUrlDraft.trim() || currentConfig.defaultBaseUrl;
    const finalModel = isCustomModel ? customModelInput.trim() || modelDraft : modelDraft;

    if (currentConfig.requiresApiKey && !trimmedKey) {
      Alert.alert('配置不完整', `${currentConfig.label} 需要填写 API Key`);
      return;
    }
    if (currentConfig.requiresBaseUrl && !trimmedUrl) {
      Alert.alert('配置不完整', `${currentConfig.label} 需要填写 Base URL`);
      return;
    }

    setAiApiKey(trimmedKey);
    setAiBaseUrl(trimmedUrl);
    setAiModel(finalModel);
    Alert.alert('已保存', 'AI 配置已更新');
  };

  const handleResetBaseUrl = () => {
    setBaseUrlDraft(currentConfig.defaultBaseUrl);
  };

  const maskedKey = aiApiKey
    ? aiApiKey.slice(0, 6) + '••••••••' + aiApiKey.slice(-4)
    : '';

  const showBaseUrl = currentConfig.requiresBaseUrl || aiProvider === 'openai';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.pageTitle}>设置</Text>

      {/* 货币设置 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>默认货币</Text>
        <View style={styles.card}>
          <View style={styles.currencyGrid}>
            {SUPPORTED_CURRENCIES.map(c => (
              <TouchableOpacity
                key={c.code}
                style={[styles.currencyItem, defaultCurrency === c.code && styles.currencyItemSelected]}
                onPress={() => handleCurrencyChange(c.code)}
                activeOpacity={0.7}
              >
                <Text style={styles.currencySymbol}>{c.symbol}</Text>
                <Text style={[styles.currencyCode, defaultCurrency === c.code && styles.currencyCodeSelected]}>{c.code}</Text>
                <Text style={styles.currencyName}>{c.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* 通知设置 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>提醒通知</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.rowInfo}>
              <Text style={styles.rowTitle}>续费提醒</Text>
              <Text style={styles.rowDesc}>提前 {renewalReminderDays} 天推送通知</Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={handleNotificationToggle}
              trackColor={{ false: Colors.border, true: Colors.primary }}
              thumbColor={Colors.surface}
            />
          </View>
          <View style={styles.divider} />
          <Text style={styles.rowTitle}>提前天数</Text>
          <View style={styles.daysRow}>
            {[3, 5, 7, 14].map(d => (
              <TouchableOpacity
                key={d}
                style={[styles.dayOption, renewalReminderDays === d && styles.dayOptionSelected]}
                onPress={() => setRenewalReminderDays(d)}
              >
                <Text style={[styles.dayText, renewalReminderDays === d && styles.dayTextSelected]}>{d}天</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* AI 配置 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>AI 配置</Text>
        <View style={styles.card}>

          {/* Provider 选择 */}
          <Text style={styles.fieldLabel}>AI 服务商</Text>
          <View style={styles.providerGrid}>
            {AI_PROVIDERS.map(p => {
              const cfg = AI_PROVIDER_CONFIGS[p];
              const selected = aiProvider === p;
              return (
                <TouchableOpacity
                  key={p}
                  style={[styles.providerCard, selected && styles.providerCardSelected]}
                  onPress={() => handleProviderChange(p)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.providerIcon}>{cfg.icon}</Text>
                  <Text style={[styles.providerLabel, selected && styles.providerLabelSelected]} numberOfLines={2}>
                    {cfg.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.divider} />

          {/* 模型选择 */}
          <Text style={styles.fieldLabel}>模型</Text>
          <View style={styles.modelList}>
            {currentConfig.modelPresets.map(m => (
              <TouchableOpacity
                key={m}
                style={[styles.modelOption, modelDraft === m && !isCustomModel && styles.modelOptionSelected]}
                onPress={() => handleModelSelect(m)}
                activeOpacity={0.7}
              >
                <Text style={[styles.modelText, modelDraft === m && !isCustomModel && styles.modelTextSelected]}>{m}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.modelOption, isCustomModel && styles.modelOptionSelected]}
              onPress={() => handleModelSelect('__custom__')}
              activeOpacity={0.7}
            >
              <Text style={[styles.modelText, isCustomModel && styles.modelTextSelected]}>自定义...</Text>
            </TouchableOpacity>
          </View>
          {isCustomModel && (
            <TextInput
              style={[styles.input, { marginTop: Spacing.xs }]}
              value={customModelInput}
              onChangeText={setCustomModelInput}
              placeholder="输入模型名称，如 llama3.2"
              placeholderTextColor={Colors.textTertiary}
              autoCapitalize="none"
              autoCorrect={false}
            />
          )}

          <View style={styles.divider} />

          {/* API Key */}
          {currentConfig.requiresApiKey && (
            <>
              <Text style={styles.fieldLabel}>API Key</Text>
              <Text style={styles.fieldDesc}>{currentConfig.apiKeyPlaceholder ? `以 ${currentConfig.apiKeyPlaceholder.split('...')[0]}... 开头` : ''}</Text>
              <View style={styles.inputRow}>
                <TextInput
                  style={[styles.input, styles.inputFlex]}
                  value={apiKeyDraft}
                  onChangeText={setApiKeyDraft}
                  placeholder={currentConfig.apiKeyPlaceholder}
                  placeholderTextColor={Colors.textTertiary}
                  secureTextEntry={!showApiKey}
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                />
                <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowApiKey(v => !v)}>
                  <Text style={styles.eyeIcon}>{showApiKey ? '🙈' : '👁'}</Text>
                </TouchableOpacity>
              </View>
              {aiApiKey && aiProvider === aiProvider ? (
                <Text style={styles.savedHint}>当前已保存：{maskedKey}</Text>
              ) : (
                <Text style={styles.warningHint}>⚠️ 未配置，AI 分析功能不可用</Text>
              )}
              <View style={styles.divider} />
            </>
          )}

          {/* Base URL */}
          {showBaseUrl && (
            <>
              <View style={styles.labelRow}>
                <Text style={styles.fieldLabel}>API Base URL</Text>
                <TouchableOpacity onPress={handleResetBaseUrl}>
                  <Text style={styles.resetBtn}>重置默认</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.fieldDesc}>
                {currentConfig.requiresBaseUrl ? '必填，如 http://localhost:11434/api' : '使用第三方代理或自定义端点时修改'}
              </Text>
              <TextInput
                style={styles.input}
                value={baseUrlDraft}
                onChangeText={setBaseUrlDraft}
                placeholder={currentConfig.defaultBaseUrl}
                placeholderTextColor={Colors.textTertiary}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
              <View style={styles.divider} />
            </>
          )}

          <TouchableOpacity style={styles.saveBtn} onPress={handleSaveAiConfig} activeOpacity={0.8}>
            <Text style={styles.saveBtnText}>保存 AI 配置</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 数据管理 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>数据管理</Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.actionRow} onPress={handleExport} activeOpacity={0.7}>
            <Text style={styles.actionIcon}>📤</Text>
            <View style={styles.rowInfo}>
              <Text style={styles.rowTitle}>导出 CSV</Text>
              <Text style={styles.rowDesc}>导出所有订阅和资产数据</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 关于 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>关于</Text>
        <View style={styles.card}>
          <View style={styles.aboutRow}>
            <Text style={styles.appName}>DailyCost</Text>
            <Text style={styles.appDesc}>追踪每日固定开销，由 AI 驱动优化建议</Text>
            <Text style={styles.version}>v1.0.0</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.base, paddingBottom: Spacing.xxl },
  pageTitle: { ...Typography.h2, color: Colors.textPrimary, marginBottom: Spacing.lg },
  section: { marginBottom: Spacing.lg },
  sectionTitle: { ...Typography.label, color: Colors.textSecondary, marginBottom: Spacing.sm, textTransform: 'uppercase', letterSpacing: 0.5 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.base, ...Shadow.sm },
  currencyGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  currencyItem: { flexBasis: '30%', alignItems: 'center', padding: Spacing.sm, borderRadius: Radius.md, backgroundColor: Colors.borderLight, borderWidth: 1.5, borderColor: 'transparent' },
  currencyItemSelected: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  currencySymbol: { fontSize: 20, marginBottom: 2 },
  currencyCode: { ...Typography.label, color: Colors.textSecondary },
  currencyCodeSelected: { color: Colors.primary, fontWeight: '700' },
  currencyName: { ...Typography.caption, color: Colors.textTertiary },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowInfo: { flex: 1 },
  rowTitle: { ...Typography.label, color: Colors.textPrimary },
  rowDesc: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  divider: { height: 1, backgroundColor: Colors.borderLight, marginVertical: Spacing.md },
  daysRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm },
  dayOption: { flex: 1, alignItems: 'center', paddingVertical: Spacing.sm, borderRadius: Radius.md, backgroundColor: Colors.borderLight, borderWidth: 1.5, borderColor: 'transparent' },
  dayOptionSelected: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  dayText: { ...Typography.label, color: Colors.textSecondary },
  dayTextSelected: { color: Colors.primary, fontWeight: '700' },
  actionRow: { flexDirection: 'row', alignItems: 'center' },
  actionIcon: { fontSize: 20, marginRight: Spacing.md },
  chevron: { ...Typography.h3, color: Colors.textTertiary },
  aboutRow: { alignItems: 'center', paddingVertical: Spacing.sm },
  appName: { ...Typography.h3, color: Colors.primary, marginBottom: Spacing.xs },
  appDesc: { ...Typography.bodySmall, color: Colors.textSecondary, textAlign: 'center', marginBottom: Spacing.xs },
  version: { ...Typography.caption, color: Colors.textTertiary },
  // AI 配置
  fieldLabel: { ...Typography.label, color: Colors.textPrimary, marginBottom: 2 },
  fieldDesc: { ...Typography.caption, color: Colors.textTertiary, marginBottom: Spacing.sm },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 },
  resetBtn: { ...Typography.caption, color: Colors.primary },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, marginBottom: Spacing.xs },
  input: {
    backgroundColor: Colors.borderLight,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    ...Typography.bodySmall,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.xs,
  },
  inputFlex: { flex: 1, marginBottom: 0 },
  eyeBtn: { padding: Spacing.sm },
  eyeIcon: { fontSize: 16 },
  savedHint: { ...Typography.caption, color: Colors.success, marginBottom: Spacing.xs },
  warningHint: { ...Typography.caption, color: Colors.warning, marginBottom: Spacing.xs },
  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: Spacing.sm + 2,
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  saveBtnText: { ...Typography.button, color: Colors.textInverse },
  // Provider 网格
  providerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginTop: Spacing.xs, marginBottom: Spacing.xs },
  providerCard: {
    flexBasis: '47%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: Colors.borderLight,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  providerCardSelected: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  providerIcon: { fontSize: 18 },
  providerLabel: { ...Typography.caption, color: Colors.textSecondary, flex: 1 },
  providerLabelSelected: { color: Colors.primary, fontWeight: '700' },
  // 模型列表
  modelList: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs, marginTop: Spacing.xs },
  modelOption: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    backgroundColor: Colors.borderLight,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  modelOptionSelected: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  modelText: { ...Typography.caption, color: Colors.textSecondary },
  modelTextSelected: { color: Colors.primary, fontWeight: '600' },
});
