import * as IntentLauncher from 'expo-intent-launcher';
import { Linking } from 'react-native';

export async function setAlarm(hour: number, minute: number): Promise<void> {
  await IntentLauncher.startActivityAsync('android.intent.action.SET_ALARM', {
    extra: { 'android.intent.extra.alarm.HOUR': hour, 'android.intent.extra.alarm.MINUTES': minute }
  });
}

export async function setTimer(seconds: number): Promise<void> {
  await IntentLauncher.startActivityAsync('android.intent.action.SET_TIMER', {
    extra: { 'android.intent.extra.alarm.LENGTH': seconds }
  });
}

export async function openUrl(url: string): Promise<void> {
  await Linking.openURL(url);
}
