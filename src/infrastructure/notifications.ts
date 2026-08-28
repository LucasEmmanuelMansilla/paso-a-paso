import notifee, { AndroidImportance } from '@notifee/react-native';
import { Platform } from 'react-native';

const CHANNEL_ID = 'paso-events';

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: 'Paso a Paso',
    importance: AndroidImportance.DEFAULT,
  });
}

export async function notify(title: string, body: string): Promise<void> {
  try {
    await ensureChannel();
    await notifee.displayNotification({
      title,
      body,
      android: {
        channelId: CHANNEL_ID,
        pressAction: { id: 'default' },
      },
    });
  } catch {
    // Las notificaciones no deben romper el flujo principal.
  }
}
