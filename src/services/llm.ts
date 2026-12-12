import { initLlama, type LlamaContext } from 'llama.rn';
import type { Persona, Turn } from '../types';

let context: LlamaContext | null = null;

const STYLE: Record<Persona, string> = {
  kisa: 'Tek cümleyle, net cevap ver.',
  arkadas: 'Sıcak bir arkadaş gibi, en fazla üç kısa cümleyle konuş.',
  ogretmen: 'Sabırlı bir öğretmen gibi basit bir örnekle açıkla. En fazla beş cümle.'
};

export async function loadModel(path: string): Promise<void> {
  await unloadModel();
  context = await initLlama({ model: path, n_ctx: 1536, n_threads: 4, n_gpu_layers: 0, use_mlock: false });
}

export async function unloadModel(): Promise<void> {
  const old = context;
  context = null;
  if (old) {
    await old.stopCompletion();
    await old.release();
  }
}

export async function stopGeneration(): Promise<void> {
  if (context) await context.stopCompletion();
}

export async function generate(
  question: string, history: Turn[], persona: Persona, facts: string[], onToken: (t: string) => void
): Promise<{ text: string; tokensPerSecond: number }> {
  if (!context) throw new Error('Model yüklü değil.');
  const memory = facts.length ? ` Kullanıcı hakkında bildiklerin: ${facts.slice(-8).join('; ')}.` : '';
  const system = `Adın Yankı. Her zaman Türkçe konuşan bir sesli asistansın. Liste, emoji ve işaret kullanma. Bilmediğin şeyi uydurma. ${STYLE[persona]}${memory}`;
  const past = history.filter((t) => t.assistant).slice(-3).flatMap((t) => [
    { role: 'user', content: t.user.slice(0, 300) },
    { role: 'assistant', content: t.assistant.slice(0, 400) }
  ]);
  const res = await context.completion(
    {
      messages: [{ role: 'system', content: system }, ...past, { role: 'user', content: question.slice(0, 600) }],
      jinja: true,
      enable_thinking: false,
      n_predict: persona === 'ogretmen' ? 280 : 160,
      temperature: 0.6,
      top_p: 0.9,
      penalty_repeat: 1.1,
      stop: ['<end_of_turn>', '<|im_end|>', '<|endoftext|>', '</s>']
    },
    (data) => onToken(data.token)
  );
  return { text: res.text.trim(), tokensPerSecond: res.timings?.predicted_per_second ?? 0 };
}
