import type { ModelInfo } from './types';

const hf = (repo: string, file: string) => `https://huggingface.co/${repo}/resolve/main/${file}`;
const qwen = 'unsloth/Qwen3.5-0.8B-GGUF';
const gemma = 'unsloth/gemma-3-1b-it-GGUF';

export const MODELS: ModelInfo[] = [
  { id: 'hafif', title: 'Hafif (Qwen 0.8B)', detail: '2-3 GB RAM. En hızlısı, Türkçesi zayıf.',
    file: 'Qwen3.5-0.8B-Q3_K_M.gguf', url: hf(qwen, 'Qwen3.5-0.8B-Q3_K_M.gguf'), sizeMB: 470 },
  { id: 'dengeli', title: 'Dengeli (Qwen 0.8B)', detail: '3-4 GB RAM.',
    file: 'Qwen3.5-0.8B-Q4_K_M.gguf', url: hf(qwen, 'Qwen3.5-0.8B-Q4_K_M.gguf'), sizeMB: 533 },
  { id: 'kaliteli', title: 'Kaliteli (Gemma 3 1B)', detail: '4 GB ve üzeri. Daha iyi Türkçe. Gemma lisansı geçerlidir.',
    file: 'gemma-3-1b-it-Q4_K_M.gguf', url: hf(gemma, 'gemma-3-1b-it-Q4_K_M.gguf'), sizeMB: 806 }
];

export function recommendModel(ramBytes: number | null): string {
  const gb = (ramBytes ?? 0) / 1024 ** 3;
  if (gb > 4.5) return 'kaliteli';
  if (gb > 2.8) return 'dengeli';
  return 'hafif';
}
