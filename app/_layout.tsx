import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { bootstrap } from '@/bootstrap';

export default function RootLayout() {
  useEffect(() => {
    bootstrap().catch(console.error);
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="expense/add-subscription" options={{ presentation: 'modal' }} />
          <Stack.Screen name="expense/add-asset" options={{ presentation: 'modal' }} />
          <Stack.Screen name="expense/[id]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="ai/analysis" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="budget/index" options={{ presentation: 'modal' }} />
          <Stack.Screen name="report/export" options={{ presentation: 'modal' }} />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
