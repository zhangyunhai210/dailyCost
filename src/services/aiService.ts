import { streamText } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createOpenAI } from '@ai-sdk/openai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOllama } from 'ollama-ai-provider-v2';
import type { SubscriptionExpense, AssetExpense, DailyCostSnapshot } from '@/domain/expense';
import type { AiAnalysisReport, AiSuggestion } from '@/domain/aiAnalysis';
import { useAiStore } from '@/store/useAiStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { type AiProvider, AI_PROVIDER_CONFIGS } from '@/config/aiProviders';

const SYSTEM_PROMPT = `你是一位专业的个人财务顾问，擅长分析订阅服务和资产的性价比。
用户会提供他们的每日固定开销列表，你需要：
1. 分析费用结构，找出可优化的项目
2. 给出具体的替换/降级/取消/捆绑建议
3. 估算每项建议的每日节省金额
4. 提供简洁的总结和与同类用户的对比

**重要**：你必须严格按照以下 JSON 格式返回，不要添加任何额外文字：
{
  "summary": "总结文字（100字以内）",
  "benchmarkComparison": "与同类用户对比（50字以内）",
  "suggestions": [
    {
      "targetExpenseId": "费用ID",
      "expenseType": "subscription 或 asset",
      "type": "replace|cancel|downgrade|bundle",
      "title": "建议标题（20字以内）",
      "description": "详细说明（80字以内）",
      "potentialDailySaving": 数字（每日节省金额，CNY）,
      "alternativeName": "替代方案名称（可选）",
      "alternativeUrl": null,
      "confidence": 0到1之间的数字
    }
  ]
}`;

function buildUserMessage(
  snapshots: DailyCostSnapshot[],
  subscriptions: SubscriptionExpense[],
  assets: AssetExpense[],
  defaultCurrency: string,
): string {
  const subLines = subscriptions
    .filter(s => s.isActive)
    .map(s => {
      const snap = snapshots.find(sn => sn.expenseId === s.id);
      return `- [${s.id}] ${s.name}: ${s.amount}${s.currency}/${s.billingCycle} ≈ ${snap?.dailyCost.toFixed(2) ?? '?'}${defaultCurrency}/天`;
    });

  const assetLines = assets
    .filter(a => a.isActive)
    .map(a => {
      const snap = snapshots.find(sn => sn.expenseId === a.id);
      return `- [${a.id}] ${a.name}: ${a.totalAmount}${a.currency} 使用${a.usageYears}年 ≈ ${snap?.dailyCost.toFixed(2) ?? '?'}${defaultCurrency}/天`;
    });

  const total = snapshots.reduce((s, sn) => s + sn.dailyCost, 0);

  return `我的每日固定开销（默认货币：${defaultCurrency}）：

**订阅服务：**
${subLines.join('\n') || '（无）'}

**长期资产：**
${assetLines.join('\n') || '（无）'}

**总计每日开销：${total.toFixed(2)}${defaultCurrency}**

请分析并给出优化建议。`;
}

function createModel(provider: AiProvider, model: string, apiKey: string, baseUrl: string) {
  switch (provider) {
    case 'anthropic':
      return createAnthropic({ apiKey, baseURL: baseUrl || undefined })(model);
    case 'openai':
      return createOpenAI({ apiKey, baseURL: baseUrl || undefined })(model);
    case 'google':
      return createGoogleGenerativeAI({ apiKey })(model);
    case 'ollama':
      return createOllama({ baseURL: baseUrl || AI_PROVIDER_CONFIGS.ollama.defaultBaseUrl })(model);
  }
}

function parseAiResponse(
  raw: string,
  reportId: string,
  snapshots: DailyCostSnapshot[],
): { summary: string; benchmarkComparison: string; suggestions: AiSuggestion[] } {
  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found');
    const parsed = JSON.parse(jsonMatch[0]);

    const suggestions: AiSuggestion[] = (parsed.suggestions ?? []).map((s: Record<string, unknown>, i: number) => {
      const snap = snapshots.find(sn => sn.expenseId === s.targetExpenseId);
      return {
        id: `${reportId}_s${i}`,
        reportId,
        targetExpenseId: String(s.targetExpenseId ?? ''),
        expenseType: (s.expenseType as AiSuggestion['expenseType']) ?? 'subscription',
        type: (s.type as AiSuggestion['type']) ?? 'replace',
        title: String(s.title ?? ''),
        description: String(s.description ?? ''),
        potentialDailySaving: Number(s.potentialDailySaving ?? snap?.dailyCost ?? 0),
        alternativeName: s.alternativeName ? String(s.alternativeName) : undefined,
        alternativeUrl: s.alternativeUrl ? String(s.alternativeUrl) : undefined,
        confidence: Math.min(1, Math.max(0, Number(s.confidence ?? 0.5))),
        isAdopted: false,
      };
    });

    return {
      summary: String(parsed.summary ?? ''),
      benchmarkComparison: String(parsed.benchmarkComparison ?? ''),
      suggestions,
    };
  } catch {
    return { summary: '分析完成，但解析建议时出错。', benchmarkComparison: '', suggestions: [] };
  }
}

export async function runAiAnalysis(
  snapshots: DailyCostSnapshot[],
  subscriptions: SubscriptionExpense[],
  assets: AssetExpense[],
  defaultCurrency: string,
): Promise<void> {
  const store = useAiStore.getState();
  store.startAnalysis();

  const settings = useSettingsStore.getState();
  const { aiProvider, aiModel, aiApiKey, aiBaseUrl } = settings;
  const config = AI_PROVIDER_CONFIGS[aiProvider];

  if (config.requiresApiKey && !aiApiKey) {
    store.setError('请先在「设置 → AI 配置」中填写 API Key');
    return;
  }

  if (config.requiresBaseUrl && !aiBaseUrl) {
    store.setError('请先在「设置 → AI 配置」中填写 Base URL');
    return;
  }

  const reportId = `report_${Date.now()}`;

  try {
    const userMessage = buildUserMessage(snapshots, subscriptions, assets, defaultCurrency);
    let fullText = '';
    let inputTokens = 0;
    let outputTokens = 0;

    const model = createModel(aiProvider, aiModel, aiApiKey, aiBaseUrl);

    const result = streamText({
      model,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMessage }],
      maxOutputTokens: 1500,
    });

    for await (const chunk of result.textStream) {
      fullText += chunk;
      store.appendStreamChunk(chunk);
    }

    const usage = await result.usage;
    inputTokens = usage.inputTokens ?? 0;
    outputTokens = usage.outputTokens ?? 0;

    const { summary, benchmarkComparison, suggestions } = parseAiResponse(fullText, reportId, snapshots);
    const totalDailyCost = snapshots.reduce((s, sn) => s + sn.dailyCost, 0);

    const report: AiAnalysisReport = {
      id: reportId,
      generatedAt: Date.now(),
      totalDailyCost,
      summary,
      benchmarkComparison,
      rawResponse: fullText,
      model: `${aiProvider}/${aiModel}`,
      inputTokens,
      outputTokens,
      suggestions,
    };

    await store.finishAnalysis(report);
  } catch (err) {
    const msg = err instanceof Error ? err.message : '分析失败，请稍后重试';
    store.setError(msg);
  }
}
