// Prototype/benchmark for "learn Japanese" annotation: one batched call → furigana tokens + meanings + highlight vocab.
// Uses the same prompt builder as app.js (extracted at runtime) so the test never drifts from the extension.
// Usage: npm run test:learn [-- model1,model2]
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const apiKey = (process.env.GEMINI_API_KEY || '').trim();
if (!apiKey) { console.error('Missing GEMINI_API_KEY (.env)'); process.exit(1); }

// Pull learn-core helpers out of app.js (between the markers) and evaluate them in isolation.
const src = readFileSync(join(ROOT, 'app.js'), 'utf8');
const m = src.match(/\/\/ <learn-core>([\s\S]*?)\/\/ <\/learn-core>/);
if (!m) { console.error('learn-core block not found in app.js'); process.exit(1); }
const core = new Function(`${m[1]}; return { buildLearnPrompt, parseLearnResponse, joinTokens };`)();

const SENTENCES = readFileSync(join(ROOT, 'tests', 'samples', 'learn-sentences.txt'), 'utf8')
  .split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
  .map((line, i) => { const [ja, vi] = line.split('\t'); return { id: String(i + 1), ja, vi: vi || '' }; });

const models = (process.argv[2] || 'gemma-4-31b-it,gemini-3.1-flash-lite').split(',');

for (const model of models) {
  const t0 = Date.now();
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': apiKey, 'content-type': 'application/json' },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: core.buildLearnPrompt(SENTENCES) }] }], generationConfig: { temperature: 0.1, maxOutputTokens: 8192 } }),
  });
  const ms = Date.now() - t0;
  const j = await res.json();
  if (!res.ok) { console.log(`\n### ${model}: HTTP ${res.status} ${j.error?.message}`); continue; }
  const text = j.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  const usage = j.usageMetadata || {};
  const items = core.parseLearnResponse(text);
  console.log(`\n### ${model}: ${ms}ms, tokens in=${usage.promptTokenCount} out=${usage.candidatesTokenCount}, parsed=${items ? items.length : 'FAIL'}`);
  if (!items) { console.log(text.slice(0, 600)); continue; }
  for (const s of SENTENCES) {
    const it = items.find((x) => String(x.id) === s.id);
    if (!it) { console.log(`[${s.id}] MISSING`); continue; }
    const joined = core.joinTokens(it.tokens);
    const ok = joined.replace(/\s/g, '') === s.ja.replace(/\s/g, '');
    const ruby = (it.tokens || []).map((t) => (t.r ? `${t.t}(${t.r})` : t.t)).join('');
    const means = (it.tokens || []).filter((t) => t.m).map((t) => `${t.t}=${t.m}${t.l ? '/' + t.l : ''}`).join(', ');
    console.log(`[${s.id}] tokens-match=${ok}\n  ruby : ${ruby}\n  words: ${means}\n  vocab: ${(it.vocab || []).map((v) => `${v.w}(${v.r}) ${v.m}${v.note ? ' [' + v.note + ']' : ''}`).join(' | ')}`);
  }
}
