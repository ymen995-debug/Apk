import * as FS from 'expo-file-system/legacy';
import type { ModelInfo } from '../types';

export const modelPath = (m: ModelInfo) => `${FS.documentDirectory}${m.file}`;

export async function isDownloaded(m: ModelInfo): Promise<boolean> {
  return (await FS.getInfoAsync(modelPath(m))).exists;
}

export async function download(m: ModelInfo, onProgress: (ratio: number) => void): Promise<void> {
  const free = await FS.getFreeDiskStorageAsync();
  if (free < (m.sizeMB + 200) * 1e6) throw new Error('Telefonda yeterli boş alan yok.');
  const part = `${modelPath(m)}.part`;
  await FS.deleteAsync(part, { idempotent: true });
  const task = FS.createDownloadResumable(m.url, part, {}, (p) => {
    const total = p.totalBytesExpectedToWrite > 0 ? p.totalBytesExpectedToWrite : m.sizeMB * 1e6;
    onProgress(Math.min(1, p.totalBytesWritten / total));
  });
  const res = await task.downloadAsync();
  const info = await FS.getInfoAsync(part);
  if (!res || res.status !== 200 || !info.exists || info.size < m.sizeMB * 0.9e6) {
    await FS.deleteAsync(part, { idempotent: true });
    throw new Error('İndirme tamamlanamadı. Bağlantıyı kontrol edip tekrar deneyin.');
  }
  await FS.moveAsync({ from: part, to: modelPath(m) });
}

export async function remove(m: ModelInfo): Promise<void> {
  await FS.deleteAsync(modelPath(m), { idempotent: true });
}
