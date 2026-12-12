import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '../components/Button';
import { EchoOrb } from '../components/EchoOrb';
import type { useAssistant } from '../hooks/useAssistant';
import { colors } from '../theme';

const LABEL = { loading: 'Model yükleniyor…', idle: 'Küreye dokun ve konuş', listening: 'Dinliyorum…', thinking: 'Düşünüyorum…', speaking: 'Konuşuyorum' };
const IDEAS = ['Saat kaç?', '5 dakikalık zamanlayıcı kur', 'Bana kısa bir fıkra anlat'];

export function ChatScreen({ a, onSettings }: { a: ReturnType<typeof useAssistant>; onSettings: () => void }) {
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const scroll = useRef<ScrollView>(null);
  const turns = a.live ? [...a.data.turns, a.live] : a.data.turns;

  useEffect(() => { scroll.current?.scrollToEnd({ animated: true }); }, [turns.length, a.live?.assistant]);

  const press = () => (a.phase === 'idle' ? void a.listen() : a.phase === 'loading' ? undefined : a.interrupt());
  const send = (text: string) => { setDraft(''); a.interrupt(); void a.ask(text); };

  return (
    <View style={styles.page}>
      <View style={styles.top}>
        <Text style={styles.brand}>Yankı{a.speed ? <Text style={styles.speed}>  {a.speed.toFixed(1)} belirteç/sn</Text> : null}</Text>
        <Button label="Ayarlar" onPress={() => { a.interrupt(); onSettings(); }} />
      </View>
      <View style={styles.center}>
        <EchoOrb phase={a.phase} volume={a.volume} onPress={press} />
        <Text style={styles.status} accessibilityLiveRegion="polite">{LABEL[a.phase]}</Text>
        {a.partial ? <Text style={styles.partial}>{a.partial}</Text> : null}
        {a.notice ? <Text style={styles.notice}>{a.notice}</Text> : null}
      </View>
      <ScrollView ref={scroll} style={styles.log} contentContainerStyle={{ gap: 8 }}>
        {turns.length === 0 && IDEAS.map((i) => <Button key={i} label={i} onPress={() => send(i)} />)}
        {turns.map((t) => (
          <View key={t.id} style={{ gap: 6 }}>
            <Text style={[styles.bubble, styles.me]}>{t.user}</Text>
            {t.assistant ? <Text style={styles.bubble}>{t.assistant}</Text> : null}
          </View>
        ))}
      </ScrollView>
      {typing ? (
        <View style={styles.inputRow}>
          <TextInput style={styles.input} value={draft} onChangeText={setDraft} onSubmitEditing={() => send(draft)}
            placeholder="Sorunu yaz" placeholderTextColor={colors.dim} accessibilityLabel="Soru yazma alanı" />
          <Button label="Gönder" onPress={() => send(draft)} disabled={!draft.trim()} />
        </View>
      ) : null}
      <View style={styles.bottom}>
        <Button label="Klavye" active={typing} onPress={() => setTyping(!typing)} />
        <Button label="Eller serbest" active={a.data.settings.handsFree}
          onPress={() => a.changeSettings({ handsFree: !a.data.settings.handsFree })} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 16, gap: 8 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { color: colors.text, fontSize: 22, fontWeight: '800' },
  speed: { color: colors.dim, fontSize: 12, fontWeight: '400' },
  center: { alignItems: 'center' },
  status: { color: colors.dim, fontSize: 15 },
  partial: { color: colors.warm, fontSize: 16, marginTop: 6, textAlign: 'center' },
  notice: { color: colors.danger, fontSize: 14, marginTop: 6, textAlign: 'center' },
  log: { flex: 1 },
  bubble: { color: colors.text, backgroundColor: colors.panel, padding: 12, borderRadius: 16, alignSelf: 'flex-start', maxWidth: '90%', fontSize: 16, lineHeight: 23 },
  me: { alignSelf: 'flex-end', backgroundColor: colors.line },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, minHeight: 48, color: colors.text, backgroundColor: colors.panel, borderRadius: 24, paddingHorizontal: 16 },
  bottom: { flexDirection: 'row', justifyContent: 'center', gap: 12 }
});
