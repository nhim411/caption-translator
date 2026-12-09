// Side-by-side quality/latency test of Gemini Live translate models, mirroring the
// config app.js uses (native translationConfig vs systemInstruction prompt).
//
// Usage:
//   npm run test:live -- [targetLang] [models]   (reads GEMINI_API_KEY from .env)
//   or: GEMINI_API_KEY=... node tests/live-quality.mjs [targetLang=vi] [model1,model2,...|all] [samplePrefix]
// Output: log on stdout + tests/results/<timestamp>.json
import { GoogleGenAI, Modality } from '@google/genai';
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SAMPLES_DIR = join(HERE, 'samples');
const RESULTS_DIR = join(HERE, 'results');
const CHUNK_MS = 100;
const SAMPLE_RATE = 16000;
const TAIL_SILENCE_MS = Number(process.env.TAIL_SILENCE_MS) || 1500;
const SESSION_TIMEOUT_MS = 30000;
const TURN_GRACE_MS = 2500;

const MODELS = {
  'gemini-4-live-translate': { native: true },
  'gemini-3.8-live': { native: false },
  'gemini-3.5-live-translate-preview': { native: true },
};
const LANG_LABELS = { vi: 'Vietnamese', ja: 'Japanese', en: 'English', ko: 'Korean', zh: 'Chinese' };

const apiKey = (process.env.GEMINI_API_KEY || '').trim();
if (!apiKey) {
  console.error('Missing GEMINI_API_KEY. Copy .env.example to .env and set the key (or export GEMINI_API_KEY).');
  process.exit(1);
}
const targetLang = process.argv[2] || 'vi';
const models = (!process.argv[3] || process.argv[3] === 'all' ? Object.keys(MODELS).join(',') : process.argv[3]).split(',');
for (const m of models) {
  if (!MODELS[m]) { console.error(`Unknown model: ${m}`); process.exit(1); }
}

function readPcm(wavPath) {
  const buf = readFileSync(wavPath);
  const dataIdx = buf.indexOf('data');
  if (dataIdx < 0) throw new Error(`Not a PCM WAV: ${wavPath}`);
  return buf.subarray(dataIdx + 8);
}

function buildConfig(model) {
  const config = {
    responseModalities: [Modality.AUDIO],
    inputAudioTranscription: {},
    outputAudioTranscription: {},
    realtimeInputConfig: { activityHandling: 'NO_INTERRUPTION' },
  };
  if (MODELS[model].native) {
    config.translationConfig = { targetLanguageCode: targetLang, echoTargetLanguage: false };
    if (process.env.LIVE_SYS) config.systemInstruction = { parts: [{ text: process.env.LIVE_SYS }] };
  } else {
    config.systemInstruction = { parts: [{ text:
      `You are a professional simultaneous interpreter, not an assistant. Translate everything the speaker says into ${LANG_LABELS[targetLang] || targetLang}. Output ONLY the translation.` }] };
  }
  return config;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runOne(ai, model, pcm) {
  const res = { model, input: '', output: '', firstOutputMs: null, error: null };
  let t0 = 0;
  let done;
  const finished = new Promise((r) => { done = r; });
  let session;
  try {
    session = await ai.live.connect({
      model,
      config: buildConfig(model),
      callbacks: {
        onmessage: (m) => {
          const sc = m.serverContent;
          if (!sc) return;
          if (sc.inputTranscription?.text) res.input += sc.inputTranscription.text;
          if (sc.outputTranscription?.text) {
            if (res.firstOutputMs === null) res.firstOutputMs = Date.now() - t0;
            res.output += sc.outputTranscription.text;
          }
          if (sc.turnComplete) setTimeout(done, TURN_GRACE_MS);   // transcript dịch có thể tới trễ sau turnComplete
        },
        onerror: (e) => { res.error = e?.message || String(e); done(); },
        onclose: (e) => { if (e?.reason) res.error ??= `closed: ${e.reason}`; done(); },
      },
    });
    const bytesPerChunk = (SAMPLE_RATE * 2 * CHUNK_MS) / 1000;
    const silence = Buffer.alloc((SAMPLE_RATE * 2 * TAIL_SILENCE_MS) / 1000);
    const audio = Buffer.concat([pcm, silence]);
    t0 = Date.now();
    for (let i = 0; i < audio.length; i += bytesPerChunk) {
      session.sendRealtimeInput({ audio: {
        data: audio.subarray(i, i + bytesPerChunk).toString('base64'),
        mimeType: `audio/pcm;rate=${SAMPLE_RATE}`,
      } });
      await sleep(CHUNK_MS);
    }
    await Promise.race([finished, sleep(SESSION_TIMEOUT_MS)]);
  } catch (e) {
    res.error = e?.message || String(e);
  } finally {
    try { session?.close(); } catch { /* already closed */ }
  }
  return res;
}

// Live API chỉ có trên v1beta/v1alpha; SDK >=3.8 mặc định v1 → 404
const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: 'v1beta' } });
const samplePrefix = process.argv[4] || '';   // vd 'ja-' → chỉ chạy mẫu tiếng Nhật
const files = readdirSync(SAMPLES_DIR).filter((f) => f.endsWith('.wav') && f.startsWith(samplePrefix));
if (!files.length) {
  console.error('No samples. Run: powershell -ExecutionPolicy Bypass -File tests/make-samples.ps1');
  process.exit(1);
}
const all = [];
for (const f of files) {
  const pcm = readPcm(join(SAMPLES_DIR, f));
  const reference = readFileSync(join(SAMPLES_DIR, f.replace('.wav', '.txt')), 'utf8').trim();
  console.log(`\n=== ${f}  ->  ${targetLang}\nREF: ${reference}`);
  for (const model of models) {
    const r = await runOne(ai, model, pcm);
    all.push({ sample: f, reference, targetLang, ...r });
    const lat = r.firstOutputMs === null ? '-' : `${r.firstOutputMs}ms`;
    console.log(`\n[${model}] first-output=${lat}${r.error ? `  ERROR=${r.error}` : ''}\n  heard: ${r.input.trim()}\n  out  : ${r.output.trim()}`);
  }
}
mkdirSync(RESULTS_DIR, { recursive: true });
const outPath = join(RESULTS_DIR, `${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
writeFileSync(outPath, JSON.stringify(all, null, 2));
console.log(`\nSaved ${outPath}`);
