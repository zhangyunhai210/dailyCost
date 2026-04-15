import { Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { Colors } from '@/styles/colors';
import { Typography } from '@/styles/typography';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textTertiary,
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          // web 上没有 safe area，paddingBottom 必须为 0 否则文案被底部 inset 遮挡
          paddingBottom: Platform.OS === 'web' ? 0 : 4,
          paddingTop: 4,
          height: Platform.OS === 'web' ? 56 : undefined,
        },
        tabBarItemStyle: Platform.OS === 'web' ? {
          paddingVertical: 6,
        } : undefined,
        tabBarLabelStyle: { ...Typography.caption, fontSize: 10 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: '今日', tabBarIcon: ({ color }) => <TabIcon emoji="🏠" color={color} /> }}
      />
      <Tabs.Screen
        name="subscriptions"
        options={{ title: '订阅', tabBarIcon: ({ color }) => <TabIcon emoji="📋" color={color} /> }}
      />
      <Tabs.Screen
        name="assets"
        options={{ title: '资产', tabBarIcon: ({ color }) => <TabIcon emoji="💻" color={color} /> }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: '设置', tabBarIcon: ({ color }) => <TabIcon emoji="⚙️" color={color} /> }}
      />
    </Tabs>
  );
}

function TabIcon({ emoji, color }: { emoji: string; color: string }) {
  const { Text } = require('react-native');
  return <Text style={{ fontSize: 20, opacity: color === Colors.primary ? 1 : 0.5 }}>{emoji}</Text>;
}
