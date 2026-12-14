// Generate Japanese meeting speech samples with Gemini TTS → tests/samples/ja-*.wav (16 kHz mono PCM16) + .txt reference.
// Usage: npm run samples:ja   (reads GEMINI_API_KEY from .env)
import { GoogleGenAI } from '@google/genai';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), 'samples');
const TTS_MODEL = process.env.TTS_MODEL || 'gemini-3.8-flash-tts';
const TTS_RATE = 24000;   // Gemini TTS output
const OUT_RATE = 16000;   // Live API input
const VOICE = 'Kore';

const SAMPLES = {
  'ja-progress': '皆さん、お疲れ様です。今日はプロジェクトの進捗についてご報告します。バックエンドのAPIは八十パーセント完了しました。今週の金曜日までにステージング環境へデプロイする予定です。',
  'ja-katakana': 'ええと、ログインのときにタイムアウトエラーが発生しています。キャッシュの設定を見直して、データベースのコネクションプールを増やしたほうがいいと思います。',
  'ja-keigo': '田中部長、恐れ入りますが、見積書のご確認をお願いできますでしょうか。来月の十五日までにお客様へご回答する必要がございます。',
  'ja-filler': 'はい、はい。なるほど。そうですね、その件については、えー、来週の定例会議で改めて相談させてください。',
  // Thuật ngữ dễ dịch sai (đo hiệu quả glossary): 展開=chia sẻ (không phải triển khai), 工数, 検収, ブリッジSE, tên dự án.
  'ja-glossary': '佐々木さん、ハヤブサ案件の結合テストですが、工数が足りないので、検収は再来週にずらしてもよろしいでしょうか。あと、仕様書の差分は、オフショア側のブリッジSEに展開済みです。',
};

function pcm24kTo16k(buf) {
  const src = new Int16Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 2));
  const ratio = TTS_RATE / OUT_RATE;
  const out = new Int16Array(Math.floor(src.length / ratio));
  for (let i = 0; i < out.length; i++) {
    const x = i * ratio, i0 = Math.floor(x), f = x - i0;
    out[i] = Math.round(src[i0] * (1 - f) + (src[i0 + 1] ?? src[i0]) * f);
  }
  return Buffer.from(out.buffer);
}

function wav(pcm, rate) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

const apiKey = (process.env.GEMINI_API_KEY || '').trim();
if (!apiKey) { console.error('Missing GEMINI_API_KEY (.env)'); process.exit(1); }
const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: 'v1beta' } });
mkdirSync(OUT_DIR, { recursive: true });

// ONLY=ja-glossary,ja-keigo → chỉ tạo các mẫu này (quota TTS miễn phí rất thấp)
const only = (process.env.ONLY || '').split(',').filter(Boolean);
for (const [name, text] of Object.entries(SAMPLES).filter(([n]) => !only.length || only.includes(n))) {
  const res = await ai.models.generateContent({
    model: TTS_MODEL,
    contents: [{ parts: [{ text }] }],
    config: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } },
  });
  const data = res.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData?.data;
  if (!data) { console.error(`${name}: no audio returned`); process.exitCode = 1; continue; }
  writeFileSync(join(OUT_DIR, `${name}.wav`), wav(pcm24kTo16k(Buffer.from(data, 'base64')), OUT_RATE));
  writeFileSync(join(OUT_DIR, `${name}.txt`), text + '\n');
  console.log(`wrote ${name}.wav`);
}
