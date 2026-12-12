import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Device from 'expo-device';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '../components/Button';
import { MODELS, recommendModel } from '../models';
import { download, isDownloaded, remove } from '../services/modelManager';
import { colors } from '../theme';
import type { ModelInfo, Persona, Settings } from '../types';

const PERSONAS: { id: Persona; label: string }[] = [
  { id: 'kisa', label: 'Kısa' }, { id: 'arkadas', label: 'Arkadaş' }, { id: 'ogretmen', label: 'Öğretmen' }
];

interface Props { settings: Settings; onChange: (p: Partial<Settings>) => void; onClose: () => void }

export function SettingsScreen({ settings, onChange, onClose }: Props) {
  const [have, setHave] = useState<Record<string, boolean>>({});
  const [job, setJob] = useState<{ id: string; ratio: number } | null>(null);
  const [error, setError] = useState('');
  const best = recommendModel(Device.totalMemory);

  const refresh = async () => {
    const entries = await Promise.all(MODELS.map(async (m) => [m.id, await isDownloaded(m)] as const));
    setHave(Object.fromEntries(entries));
  };
  useEffect(() => { void refresh(); }, []);

  const get = async (m: ModelInfo) => {
    setError('');
    setJob({ id: m.id, ratio: 0 });
    try {
      await activateKeepAwakeAsync('indirme');
      await download(m, (ratio) => setJob({ id: m.id, ratio }));
      onChange({ modelId: m.id });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'İndirme başarısız.');
    } finally {
      await deactivateKeepAwake('indirme');
      setJob(null);
      await refresh();
    }
  };

  const erase = async (m: ModelInfo) => {
    if (settings.modelId === m.id) onChange({ modelId: null });
    await remove(m);
    await refresh();
  };

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Button label="Sohbete dön" onPress={onClose} disabled={!!job} />
      <Text style={styles.title}>Beyin (model)</Text>
      <Text style={styles.dim}>Bir kez indirilir, sonra cevaplar telefonda üretilir. Wi-Fi önerilir; indirme bitene kadar bu ekranda kal.</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {MODELS.map((m) => (
        <View key={m.id} style={styles.card}>
          <Text style={styles.name}>{m.title}{m.id === best ? '  • bu telefona önerilen' : ''}</Text>
          <Text style={styles.dim}>{m.detail} {m.sizeMB} MB</Text>
          <View style={styles.row}>
            {have[m.id] ? (
              <>
                <Button label={settings.modelId === m.id ? 'Seçili' : 'Seç'} active={settings.modelId === m.id} onPress={() => onChange({ modelId: m.id })} />
                <Button label="Sil" onPress={() => void erase(m)} />
              </>
            ) : (
              <Button label={job?.id === m.id ? `İniyor %${Math.round(job.ratio * 100)}` : 'İndir'} disabled={!!job} onPress={() => void get(m)} />
            )}
          </View>
        </View>
      ))}
      <Text style={styles.title}>Konuşma tarzı</Text>
      <View style={styles.row}>
        {PERSONAS.map((p) => <Button key={p.id} label={p.label} active={settings.persona === p.id} onPress={() => onChange({ persona: p.id })} />)}
      </View>
      <Text style={styles.title}>Ses hızı</Text>
      <View style={styles.row}>
        {[0.85, 1, 1.2].map((r) => <Button key={r} label={`${r}x`} active={settings.rate === r} onPress={() => onChange({ rate: r })} />)}
      </View>
      <Text style={styles.title}>Kulak</Text>
      <Button label={settings.offlineEars ? 'Çevrimdışı tanıma tercihi: açık' : 'Çevrimdışı tanıma tercihi: kapalı'}
        active={settings.offlineEars} onPress={() => onChange({ offlineEars: !settings.offlineEars })} />
      <Text style={styles.dim}>Android 13 ve üzerinde Türkçe çevrimdışı dil paketi gerekir. Eski sürümlerde yalnızca tercih iletilir; ses Google servisine gidebilir.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 12 },
  title: { color: colors.text, fontSize: 20, fontWeight: '700', marginTop: 12 },
  name: { color: colors.text, fontSize: 16, fontWeight: '700' },
  dim: { color: colors.dim, fontSize: 14, lineHeight: 20 },
  error: { color: colors.danger },
  card: { backgroundColor: colors.panel, borderRadius: 16, padding: 14, gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }
});
