export type Phase = 'loading' | 'idle' | 'listening' | 'thinking' | 'speaking';
export type Persona = 'kisa' | 'arkadas' | 'ogretmen';
export interface Turn { id: string; user: string; assistant: string }
export interface Settings {
  persona: Persona;
  rate: number;
  handsFree: boolean;
  offlineEars: boolean;
  modelId: string | null;
}
export interface ModelInfo { id: string; title: string; detail: string; file: string; url: string; sizeMB: number }
