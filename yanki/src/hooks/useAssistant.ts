import { useEffect, useRef, useState } from 'react';
import { MODELS } from '../models';
import { openUrl, setAlarm, setTimer } from '../services/device';
import { parseIntent, takeSentences, type Intent } from '../services/intents';
import { generate, loadModel, stopGeneration, unloadModel } from '../services/llm';
import { modelPath } from '../services/modelManager';
import { hasTurkishVoice, hush, say, whenQuiet } from '../services/speech';
import { DEFAULTS, load, save, type Saved } from '../services/storage';
import type { Phase, Settings, Turn } from '../types';
import { useVoiceInput } from './useVoiceInput';

export function useAssistant() {
  const [data, setData] = useState<Saved>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<Phase>('loading');
  const [live, setLive] = useState<Turn | null>(null);
  const [notice, setNotice] = useState('');
  const [speed, setSpeed] = useState(0);
  const dataRef = useRef(data);
  const running = useRef<Promise<unknown>>(Promise.resolve());
  const run = useRef(0);
  const loaded = useRef(false);

  const update = (change: (d: Saved) => Saved) => {
    const next = change(dataRef.current);
    dataRef.current = next;
    setData(next);
    void save(next).catch(() => setNotice('Kayıt yapılamadı.'));
  };

  useEffect(() => {
    void load().then((d) => { dataRef.current = d; setData(d); setReady(true); });
    void hasTurkishVoice().then((ok) => {
      if (!ok) setNotice('Türkçe ses bulunamadı. Android ayarlarında Metin okuma bölümünden Türkçe ses verisini indirin.');
    });
    return () => { hush(); void unloadModel(); };
  }, []);

  const modelId = data.settings.modelId;
  useEffect(() => {
    if (!ready) return;
    const model = MODELS.find((m) => m.id === modelId);
    loaded.current = false;
    if (!model) { void unloadModel(); setPhase('idle'); return; }
    let cancelled = false;
    setPhase('loading');
    loadModel(modelPath(model))
      .then(() => { if (!cancelled) { loaded.current = true; setPhase('idle'); } })
      .catch(() => {
        if (!cancelled) { setPhase('idle'); setNotice('Model yüklenemedi. Ayarlardan daha hafif bir model seçin.'); }
      });
    return () => { cancelled = true; };
  }, [ready, modelId]);

  const voice = useVoiceInput(
    (text) => void ask(text),
    () => setPhase('idle'),
    (msg) => { setNotice(msg); setPhase('idle'); }
  );

  const listen = async () => {
    setNotice('');
    setPhase('listening');
    if (!(await voice.start(dataRef.current.settings.offlineEars))) setPhase('idle');
  };

  const finish = (id: number, again: boolean) => {
    if (id !== run.current) return;
    setPhase('speaking');
    whenQuiet(() => {
      if (id !== run.current) return;
      if (again && dataRef.current.settings.handsFree) void listen();
      else setPhase('idle');
    });
  };

  const record = (turn: Turn) => {
    update((d) => ({ ...d, turns: [...d.turns, turn].slice(-20) }));
    setLive(null);
  };

  const runIntent = async (intent: Intent): Promise<{ reply: string; again: boolean }> => {
    const now = new Date();
    const d = dataRef.current;
    const pad = (n: number) => String(n).padStart(2, '0');
    switch (intent.type) {
      case 'time': return { reply: `Saat ${pad(now.getHours())}:${pad(now.getMinutes())}.`, again: true };
      case 'date': {
        const days = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
        const months = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
        return { reply: `Bugün ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}, ${days[now.getDay()]}.`, again: true };
      }
      case 'alarm':
        await setAlarm(intent.hour, intent.minute);
        return { reply: `Alarm isteğini ${pad(intent.hour)}:${pad(intent.minute)} için saat uygulamasına gönderdim.`, again: false };
      case 'timer':
        await setTimer(intent.seconds);
        return { reply: 'Zamanlayıcı isteğini saat uygulamasına gönderdim.', again: false };
      case 'open':
        await openUrl(intent.url);
        return { reply: `${intent.label} açılıyor.`, again: false };
      case 'note':
        update((s) => ({ ...s, notes: [...s.notes, intent.text].slice(-50) }));
        return { reply: 'Not aldım.', again: true };
      case 'readNotes':
        return { reply: d.notes.length ? `Son notların: ${d.notes.slice(-5).join('. ')}.` : 'Henüz notun yok.', again: true };
      case 'remember':
        update((s) => ({ ...s, facts: [...s.facts, intent.text].slice(-20) }));
        return { reply: 'Tamam, aklımda.', again: true };
      case 'forget':
        update((s) => ({ ...s, facts: [], notes: [], turns: [] }));
        return { reply: 'Notları, hafızayı ve sohbeti sildim.', again: true };
      case 'math': return { reply: `Sonuç ${String(intent.result).replace('.', ',')}.`, again: true };
      case 'repeat': return { reply: d.turns[d.turns.length - 1]?.assistant ?? 'Tekrar edecek bir şey yok.', again: true };
      case 'stop': return { reply: 'Tamam.', again: false };
    }
  };

  async function ask(question: string) {
    const q = question.trim();
    if (!q) return;
    hush();
    const id = ++run.current;
    const turn: Turn = { id: `${Date.now()}`, user: q, assistant: '' };
    setLive(turn);
    setNotice('');
    setPhase('thinking');
    const { rate, persona } = dataRef.current.settings;
    try {
      const intent = parseIntent(q);
      if (intent) {
        const { reply, again } = await runIntent(intent);
        if (intent.type !== 'forget') record({ ...turn, assistant: reply });
        else setLive(null);
        say(reply, rate);
        finish(id, again);
        return;
      }
      if (!loaded.current) throw new Error('Model hazır değil. Ayarlardan bir model indirip seçin.');
      let text = '';
      let buffer = '';
      await running.current.catch(() => {});
      if (id !== run.current) return;
      setLive(turn);
      const job = generate(q, dataRef.current.turns, persona, dataRef.current.facts, (token) => {
        if (id !== run.current) return;
        text += token;
        buffer += token;
        setLive({ ...turn, assistant: text.trimStart() });
        const { ready: sentences, rest } = takeSentences(buffer);
        buffer = rest;
        if (sentences.length) { setPhase('speaking'); sentences.forEach((s) => say(s, rate)); }
      });
      running.current = job;
      const result = await job;
      if (id !== run.current) { if (text.trim()) record({ ...turn, assistant: text.trim() }); return; }
      say(buffer, rate);
      setSpeed(result.tokensPerSecond);
      record({ ...turn, assistant: result.text || text.trim() });
      finish(id, true);
    } catch (e) {
      setLive(null);
      setPhase('idle');
      setNotice(e instanceof Error ? e.message : 'Bir şeyler ters gitti.');
    }
  }

  const interrupt = () => {
    run.current++;
    hush();
    voice.cancel();
    void stopGeneration();
    setLive(null);
    setPhase('idle');
  };

  const changeSettings = (patch: Partial<Settings>) =>
    update((d) => ({ ...d, settings: { ...d.settings, ...patch } }));

  return { data, ready, phase, live, notice, speed, partial: voice.partial, volume: voice.volume, ask, listen, interrupt, changeSettings, setNotice };
}
