import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useRef, useState } from 'react';
import { Platform } from 'react-native';

export function useVoiceInput(onFinal: (text: string) => void, onSilence: () => void, onProblem: (msg: string) => void) {
  const [partial, setPartial] = useState('');
  const [volume, setVolume] = useState(0);
  const active = useRef(false);

  useSpeechRecognitionEvent('result', (e) => {
    const text = e.results[0]?.transcript ?? '';
    if (!active.current) return;
    if (e.isFinal && text.trim()) { active.current = false; setPartial(''); onFinal(text); }
    else setPartial(text);
  });
  useSpeechRecognitionEvent('volumechange', (e) => setVolume(Math.max(0, Math.min(1, (e.value + 2) / 12))));
  useSpeechRecognitionEvent('end', () => {
    setVolume(0);
    setPartial('');
    if (active.current) { active.current = false; onSilence(); }
  });
  useSpeechRecognitionEvent('error', (e) => {
    if (e.error !== 'no-speech' && e.error !== 'aborted') {
      onProblem('Sesi tanıyamadım (' + e.error + '). Yazarak da sorabilirsin.');
    }
  });

  const start = async (offline: boolean) => {
    try {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) { onProblem('Mikrofon izni verilmedi.'); return false; }
      if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
        onProblem('Bu telefonda ses tanıma servisi yok. Klavyeyle yazabilirsin.');
        return false;
      }
      active.current = true;
      ExpoSpeechRecognitionModule.start({
        lang: 'tr-TR',
        interimResults: true,
        continuous: false,
        requiresOnDeviceRecognition: offline && Number(Platform.Version) >= 33,
        androidIntentOptions: offline ? { EXTRA_PREFER_OFFLINE: true } : {},
        volumeChangeEventOptions: { enabled: true, intervalMillis: 120 }
      });
      return true;
    } catch {
      active.current = false;
      onProblem('Mikrofon başlatılamadı.');
      return false;
    }
  };

  const cancel = () => { active.current = false; ExpoSpeechRecognitionModule.abort(); };

  return { partial, volume, start, cancel };
}
