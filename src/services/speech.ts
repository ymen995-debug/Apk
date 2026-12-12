import * as Speech from 'expo-speech';

let pending = 0;
let generation = 0;
let idle: (() => void) | null = null;

export function say(text: string, rate: number): void {
  const clean = text.replace(/[*_#`>]/g, '').trim();
  if (!clean) return;
  const mine = generation;
  pending++;
  const done = () => {
    if (mine !== generation) return;
    pending--;
    if (pending === 0) { const f = idle; idle = null; f?.(); }
  };
  Speech.speak(clean, { language: 'tr-TR', rate, onDone: done, onStopped: done, onError: done });
}

export function whenQuiet(callback: () => void): void {
  if (pending === 0) callback();
  else idle = callback;
}

export function hush(): void {
  generation++;
  pending = 0;
  idle = null;
  void Speech.stop();
}

export async function hasTurkishVoice(): Promise<boolean> {
  const voices = await Speech.getAvailableVoicesAsync();
  return voices.length === 0 || voices.some((v) => v.language.toLowerCase().startsWith('tr'));
}
