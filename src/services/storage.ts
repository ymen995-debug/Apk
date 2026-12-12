import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Settings, Turn } from '../types';

export interface Saved { settings: Settings; turns: Turn[]; notes: string[]; facts: string[] }

export const DEFAULTS: Saved = {
  settings: { persona: 'arkadas', rate: 1, handsFree: false, offlineEars: false, modelId: null },
  turns: [], notes: [], facts: []
};

const KEY = 'yanki-v1';

export async function load(): Promise<Saved> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const data = JSON.parse(raw) as Partial<Saved>;
    return { ...DEFAULTS, ...data, settings: { ...DEFAULTS.settings, ...data.settings } };
  } catch {
    return DEFAULTS;
  }
}

export async function save(data: Saved): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify({ ...data, turns: data.turns.slice(-20) }));
}
