// Saf fonksiyonlar: modele gitmeden, anında çalışan Türkçe komutlar.
export type Intent =
  | { type: 'time' } | { type: 'date' }
  | { type: 'alarm'; hour: number; minute: number }
  | { type: 'timer'; seconds: number }
  | { type: 'open'; url: string; label: string }
  | { type: 'note'; text: string } | { type: 'readNotes' }
  | { type: 'remember'; text: string } | { type: 'forget' }
  | { type: 'math'; result: number }
  | { type: 'stop' } | { type: 'repeat' };

export function lower(s: string): string {
  return s.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase().replace(/[’`]/g, "'").trim();
}

const UNITS: Record<string, number> = { bir: 1, iki: 2, üç: 3, dört: 4, beş: 5, altı: 6, yedi: 7, sekiz: 8, dokuz: 9 };
const TENS: Record<string, number> = { on: 10, yirmi: 20, otuz: 30, kırk: 40, elli: 50 };

/** "sekize" -> "sekiz", "dörde" -> "dört" (yalnızca alarm saatlerinde kullanılır) */
function bare(s: string): string {
  return s.split(/\s+/).map((w) => {
    const m = w.match(/^(bir|iki|üç|dör[td]|beş|altı|yedi|sekiz|dokuz|on|yirmi)'?(?:y?[ae]|[dt][ae])$/);
    return m ? m[1]!.replace('dörd', 'dört') : w;
  }).join(' ');
}

/** "on beş" -> "15" */
export function digits(s: string): string {
  const out: string[] = [];
  const words = s.split(/\s+/);
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    if (w in TENS) {
      const next = words[i + 1];
      if (next !== undefined && next in UNITS) { out.push(String(TENS[w]! + UNITS[next]!)); i++; }
      else out.push(String(TENS[w]));
    } else if (w in UNITS && w !== 'bir') out.push(String(UNITS[w]));
    else out.push(w);
  }
  return out.join(' ');
}

const enc = encodeURIComponent;
const open = (url: string, label: string): Intent => ({ type: 'open', url, label });

function clean(q: string): string {
  return q.replace(/\s+(diye|adlı|isimli)$/, '').replace(/'(y?[ıiuü]|[yn]?[ae])$/, '').trim();
}

export function parseIntent(input: string): Intent | null {
  const raw = input.trim().replace(/[.?!]+$/, '');
  const t = lower(raw);
  if (!t) return null;

  if (/^(dur|sus|yeter|kapat|tamam dur)$/.test(t)) return { type: 'stop' };
  if (/^(tekrar et|tekrarla|bir daha söyle)$/.test(t)) return { type: 'repeat' };
  if (/^(saat kaç|saati söyle)$/.test(t)) return { type: 'time' };
  if (/^(bugün günlerden ne|bugünün tarihi( ne)?|tarih ne|bugün ayın kaçı)$/.test(t)) return { type: 'date' };
  if (/^(notlarımı|notları) (oku|söyle)$/.test(t)) return { type: 'readNotes' };
  if (/^(hafızanı sil|her şeyi unut)$/.test(t)) return { type: 'forget' };

  let m = raw.match(/^(?:not al|not et|şunu not al)[\s:,]+(.+)$/i);
  if (m) return { type: 'note', text: m[1]!.trim() };
  m = raw.match(/^(?:bunu hatırla|şunu hatırla|unutma)[\s:,]+(.+)$/i);
  if (m) return { type: 'remember', text: m[1]!.trim() };

  const d = digits(t);

  const later = /\d+\s*(?:dakika|dk|saniye|saat)\s*sonra/.test(d);
  if (/alarm/.test(d) && /(kur|ayarla)/.test(d) && !later) {
    const h = digits(bare(t)).match(/(\d{1,2})(?:[:.](\d{2}))?/);
    if (h) {
      let hour = Number(h[1]);
      let minute = h[2] ? Number(h[2]) : 0;
      if (/buçu[kğ]/.test(d)) minute = 30;
      if (/(akşam|gece|öğleden sonra)/.test(d) && hour < 12) {
        // "gece 2" sabaha karşıdır, "gece 11" ise akşamdır
        if (!(/gece/.test(d) && hour < 6)) hour += 12;
      }
      if (/gece 12/.test(d)) hour = 0;
      if (hour < 24 && minute < 60) return { type: 'alarm', hour, minute };
    }
  }

  if (/(zamanlayıcı|geri sayım|sayaç)/.test(d) || (later && /alarm/.test(d))) {
    let seconds = 0;
    const units: [RegExp, number][] = [[/(\d+)\s*saat/, 3600], [/(\d+)\s*(?:dakika|dk)/, 60], [/(\d+)\s*(?:saniye|sn)/, 1]];
    for (const [re, k] of units) { const x = d.match(re); if (x) seconds += Number(x[1]) * k; }
    if (seconds > 0 && seconds <= 86400) return { type: 'timer', seconds };
  }

  m = t.match(/^(?:youtube'?d[ae]n?) (.+?) (?:aç|ara|oynat)$/) ?? t.match(/^(.+?) youtube'?d[ae] (?:aç|ara|oynat)$/);
  if (m) return open(`https://www.youtube.com/results?search_query=${enc(clean(m[1]!))}`, 'YouTube');
  m = t.match(/^(?:spotify'?d[ae]n?) (.+?) (?:aç|ara|çal)$/) ?? t.match(/^(.+?) spotify'?d[ae] (?:aç|ara|çal)$/);
  if (m) return open(`https://open.spotify.com/search/${enc(clean(m[1]!))}`, 'Spotify');
  m = t.match(/^(?:google'?d[ae]n?|internette|webde) (.+?) (?:ara|arat|bul)$/) ?? t.match(/^(.+?) (?:google'?d[ae]|internette) (?:ara|arat)$/);
  if (m) return open(`https://www.google.com/search?q=${enc(clean(m[1]!))}`, 'Google araması');
  m = t.match(/^(.+?) (?:için )?(?:yol tarifi(?: ver| aç)?|nasıl gid(?:erim|ilir))$/);
  if (m) return open(`https://www.google.com/maps/dir/?api=1&destination=${enc(clean(m[1]!))}`, 'Harita');
  m = t.match(/^(\+?[\d ]{3,})(?:'?[yn]?[ae])? (?:numarasını )?ara$/);
  if (m) return open(`tel:${m[1]!.replace(/\s/g, '')}`, 'Telefon');

  const e = d.replace(/^hesapla:?\s*/, '').replace(/\s*(kaç eder|kaçtır|kaç|eder)$/, '');
  m = e.match(/^(\d+(?:[.,]\d+)?)\s*(artı|eksi|çarpı|bölü|\+|-|x|\*|\/)\s*(\d+(?:[.,]\d+)?)$/);
  if (m) {
    const a = Number(m[1]!.replace(',', '.'));
    const b = Number(m[3]!.replace(',', '.'));
    const op = m[2]!;
    const r = /artı|\+/.test(op) ? a + b : /eksi|-/.test(op) ? a - b : /bölü|\//.test(op) ? a / b : a * b;
    if (Number.isFinite(r)) return { type: 'math', result: Math.round(r * 10000) / 10000 };
  }
  return null;
}

/** Akan metinden seslendirilmeye hazır cümleleri ayırır. */
export function takeSentences(buffer: string): { ready: string[]; rest: string } {
  const ready: string[] = [];
  let rest = buffer;
  for (;;) {
    const m = rest.match(/^([\s\S]{6,}?[.!?…\n])(\s+)/);
    if (!m) break;
    ready.push(m[1]!.trim());
    rest = rest.slice(m[0].length);
  }
  return { ready, rest };
}
