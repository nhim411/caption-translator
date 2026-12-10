// Test biên bản họp: trích khối <minutes-core> từ app.js, kiểm tra offline rồi gọi model thật.
// node --env-file=.env tests/minutes.mjs   (ANTHROPIC_API_KEY → Claude; không có → Gemini)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const core = src.match(/\/\/ <minutes-core>[\s\S]*?\/\/ <\/minutes-core>/)[0];
const M = new Function(core + '\nreturn { MINUTES_SCHEMA, buildMinutesPrompt, normalizeMinutes, parseMinutesJson, buildMinutesHtml };')();

const lines = readFileSync(new URL('./samples/learn-sentences.txt', import.meta.url), 'utf8').trim().split(/\r?\n/);
const t0 = Date.UTC(2026, 11, 10, 1, 0);
const caps = lines.map((l, i) => {
  const [original, translated] = l.split('\t');
  return { author: i % 2 ? 'Tanaka' : 'Nam', original, translated, ts: `10:0${i}`, tsMs: t0 + i * 60000 };
});

// ── offline: validate + escape
const bad = M.normalizeMinutes({
  meeting_name: { vi: '<script>alert(1)</script>', ja: 'x' }, purpose: 'p',
  agenda: [{ title: 'A', points: [{ text: { vi: 'a', ja: 'b' }, refs: [1, 99, -2, 'x', 1] }], conclusion: null }, { title: '' }],
  decisions: null, actions: [{ task: 'deploy', owner: null, due: null, refs: [2] }], open_issues: [{}], next_meeting: null, notes: [],
}, caps.length);
assert.deepEqual(bad.agenda[0].points[0].refs, [1]);
assert.equal(bad.agenda.length, 1);
assert.equal(bad.decisions.length, 0);
assert.equal(bad.open_issues.length, 0);
assert.equal(bad.next_meeting, null);
assert.equal(M.normalizeMinutes({ agenda: [] }, 3), null);
const html0 = M.buildMinutesHtml(bad, [{ ...caps[0], original: '</script><img src=x onerror=alert(1)>' }], { model: 't' });
assert.ok(!html0.includes('<script>alert'), 'title escaped');
assert.ok(!html0.includes('<img src=x'), 'transcript escaped');
assert.ok(!/<\/script><img/.test(html0), 'json data escaped');
assert.deepEqual(M.parseMinutesJson('```json\n{"a":1}\n```'), { a: 1 });
const scr = html0.match(/<script>([\s\S]*?)<\/script>/)[1];
new Function(scr); // file HTML phải chạy được
console.log("offline OK");

// ── live
const ck = (process.env.ANTHROPIC_API_KEY || '').trim(), gk = (process.env.GEMINI_API_KEY || '').trim();
const prompt = M.buildMinutesPrompt(caps, { date: '10/12/2026', participants: ['Nam', 'Tanaka'] });
const t = Date.now();
let obj, model;
if (ck) {
  model = process.env.CLAUDE_MODEL || 'claude-haiku-5-5';
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': ck, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model, max_tokens: 8000, messages: [{ role: 'user', content: prompt }],
      tools: [{ name: 'write_minutes', description: 'minutes', input_schema: M.MINUTES_SCHEMA }], tool_choice: { type: 'tool', name: 'write_minutes' } }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(JSON.stringify(j.error));
  obj = j.content.find((c) => c.type === 'tool_use').input;
  console.log('usage', j.usage);
} else if (gk) {
  model = 'gemini-3.5-flash-lite';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST', headers: { 'x-goog-api-key': gk, 'content-type': 'application/json' },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt + '\n\nTRẢ VỀ DUY NHẤT JSON theo JSON Schema:\n' + JSON.stringify(M.MINUTES_SCHEMA) }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 8192, responseMimeType: 'application/json' } }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(JSON.stringify(j.error));
  obj = M.parseMinutesJson(j.candidates[0].content.parts.map((p) => p.text).join(''));
} else { console.log('skip live: no key'); process.exit(0); }
const m = M.normalizeMinutes(obj, caps.length);
assert.ok(m, 'valid minutes');
mkdirSync(new URL('./results/', import.meta.url), { recursive: true });
writeFileSync(new URL('./results/minutes.html', import.meta.url), M.buildMinutesHtml(m, caps, { date: '2026/12/10（木）', time: '10:00〜10:05（5分）', made: '2026/12/10', participants: ['Nam', 'Tanaka'], model }));
console.log(JSON.stringify({ model, ms: Date.now() - t, name: m.meeting_name, agenda: m.agenda.map((g) => [g.title.ja, g.points.length, g.conclusion && g.conclusion.ja]),
  decisions: m.decisions.map((x) => x.text.ja), actions: m.actions.map((a) => [a.task.ja, a.owner, a.due, a.refs]), open: m.open_issues.map((x) => x.text.ja), next: m.next_meeting,
  refsOk: [...m.agenda.flatMap((g) => g.points), ...m.decisions].every((x) => x.refs.length) }, null, 1));
