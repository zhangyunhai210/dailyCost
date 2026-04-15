import { Platform } from 'react-native';
import type { SubscriptionExpense } from '@/domain/expense';
import { daysUntilDate } from '@/utils/dateUtils';

// 动态导入避免 web 端报错
async function getNotifications() {
  if (Platform.OS === 'web') return null;
  return import('expo-notifications');
}

export async function requestNotificationPermission(): Promise<boolean> {
  const Notifications = await getNotifications();
  if (!Notifications) return false;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function scheduleRenewalReminder(
  sub: SubscriptionExpense,
  reminderDays: number,
): Promise<string | null> {
  const Notifications = await getNotifications();
  if (!Notifications) return null;

  const daysLeft = daysUntilDate(sub.nextRenewalDate);
  if (daysLeft > reminderDays || daysLeft < 0) return null;

  const triggerDate = new Date(sub.nextRenewalDate - reminderDays * 24 * 3600 * 1000);
  if (triggerDate <= new Date()) return null;

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: '订阅即将续费',
      body: `${sub.name} 将在 ${daysLeft} 天后续费 ${sub.amount}${sub.currency}`,
      data: { expenseId: sub.id, type: 'renewal_reminder' },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: triggerDate },
  });

  return id;
}

export async function cancelNotification(id: string): Promise<void> {
  const Notifications = await getNotifications();
  if (!Notifications) return;
  await Notifications.cancelScheduledNotificationAsync(id);
}

export async function scheduleAllRenewalReminders(
  subscriptions: SubscriptionExpense[],
  reminderDays: number,
): Promise<void> {
  const Notifications = await getNotifications();
  if (!Notifications) return;

  // 先取消所有旧的续费提醒
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const notif of scheduled) {
    if ((notif.content.data as Record<string, unknown>)?.type === 'renewal_reminder') {
      await Notifications.cancelScheduledNotificationAsync(notif.identifier);
    }
  }

  // 重新调度
  for (const sub of subscriptions) {
    if (sub.isActive) {
      await scheduleRenewalReminder(sub, reminderDays);
    }
  }
}

export async function setupNotificationHandler(): Promise<void> {
  const Notifications = await getNotifications();
  if (!Notifications) return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}
