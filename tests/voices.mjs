// Kiểm tra khối // <voice-core> trong app.js (thuần, không DOM): chuẩn hoá, chấm điểm, xếp hạng giọng.
// Có GEMINI_API_KEY → tải thư viện giọng thật và in top giọng tiếng Việt / tiếng Nhật.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const m = src.match(/\/\/ <voice-core>([\s\S]*?)\/\/ <\/voice-core>/);
if (!m) { console.error('voice-core block not found in app.js'); process.exit(1); }
const core = new Function(`${m[1]}; return { slimVoice, scoreVoice, rankVoices, voiceLangKey, cleanDesc, voiceValue, VOICE_LANG_ORDER };`)();

const raw = (o) => ({ id: 'x', type: 'prebuilt', display_name: 'X', language_code: 'vi-VN', gender: 'female', pitch: 'medium', persona: '', context: '', description: '', ...o });

// slimVoice + voiceValue
const classic = core.slimVoice(raw({ id: 'achernar', display_name: 'Achernar', language_code: 'en-US', description: 'Soft, calm.' }));
assert.equal(classic.classic, true, 'id chữ thường không gạch = giọng cổ điển đa ngôn ngữ');
assert.equal(core.voiceValue(classic), 'Achernar', 'giọng cổ điển lưu bằng tên hiển thị (tương thích cài đặt cũ)');
const native = core.slimVoice(raw({ id: 'vi-vn-advisor-1', display_name: 'Authoritative Advisor 1' }));
assert.equal(native.classic, false);
assert.equal(native.lang, 'vi-VN');
assert.equal(core.voiceValue(native), 'vi-vn-advisor-1');

// voiceLangKey
assert.equal(core.voiceLangKey('vi-VN'), 'vi');
assert.equal(core.voiceLangKey('ja-JP'), 'ja');
assert.equal(core.voiceLangKey('en-US'), 'en');
assert.equal(core.voiceLangKey('zh-CN'), 'zh-CN');

// cleanDesc bỏ câu thừa "Speaks Vietnamese." và "from Vietnam"
assert.equal(core.cleanDesc('33-year-old Lawyer from Vietnam. Speaks Vietnamese. Voice is cool, confident.'), '33-year-old Lawyer. Voice is cool, confident.');

// scoreVoice: giọng rõ/đều kiểu dẫn tin > giọng quảng cáo sôi nổi
const good = core.slimVoice(raw({ id: 'vi-a', persona: 'News & Podcast Host / Podcaster', description: 'Clear, calm and articulate voice.' }));
const bad = core.slimVoice(raw({ id: 'vi-b', persona: 'Advertising Pitch & Commerce / Commercial Voiceover', description: 'Enthusiastic, fun and breezy.' }));
assert.ok(core.scoreVoice(good) > core.scoreVoice(bad), 'giọng dẫn tin rõ ràng phải hơn giọng quảng cáo');
assert.equal(typeof core.scoreVoice(core.slimVoice(raw({}))), 'number');

// rankVoices: nhóm theo ngôn ngữ, cổ điển vào "multi", top 3 mỗi nhóm có rec, sắp theo điểm giảm dần
const list = [good, bad, classic,
  core.slimVoice(raw({ id: 'vi-c', description: 'Clear and steady.' })),
  core.slimVoice(raw({ id: 'vi-d', description: 'Whisper, breathy.' })),
  core.slimVoice(raw({ id: 'ja-a', language_code: 'ja-JP', description: 'Clear.' }))];
const ranked = core.rankVoices(list);
assert.deepEqual(Object.keys(ranked).sort(), ['ja', 'multi', 'vi']);
assert.equal(ranked.vi[0].id, 'vi-a');
assert.equal(ranked.vi.filter((v) => v.rec).length, 3);
assert.equal(ranked.vi[ranked.vi.length - 1].rec, false);
for (let i = 1; i < ranked.vi.length; i++) assert.ok(ranked.vi[i - 1].score >= ranked.vi[i].score);
assert.equal(ranked.multi[0].id, 'achernar');
assert.deepEqual(core.VOICE_LANG_ORDER.slice(0, 2), ['vi', 'ja'], 'ưu tiên Tiếng Việt > Tiếng Nhật');

// cleanDesc bỏ câu bối cảnh nhiễu "Currently ..."
assert.equal(core.cleanDesc('37-year-old Podcast Interviewer. Currently in an oscar winning film. Sounds confident and clear.'), '37-year-old Podcast Interviewer. Sounds confident and clear.');

// Gợi ý đa dạng giới tính: có giọng nam trong top gợi ý dù điểm thấp hơn các giọng nữ
const mixed = core.rankVoices([
  core.slimVoice(raw({ id: 'vi-f1', description: 'Clear, calm.' })),
  core.slimVoice(raw({ id: 'vi-f2', description: 'Clear, steady.' })),
  core.slimVoice(raw({ id: 'vi-f3', description: 'Clear, crisp.' })),
  core.slimVoice(raw({ id: 'vi-m1', gender: 'male', description: 'Warm.' })),
]).vi;
assert.equal(mixed.filter((v) => v.rec).length, 3);
assert.ok(mixed.some((v) => v.rec && v.gender === 'male'), 'top gợi ý phải có giọng nam khi có');
assert.ok(mixed.some((v) => v.rec && v.gender === 'female'));
for (let i = 1; i < mixed.length; i++) assert.ok(mixed[i - 1].score >= mixed[i].score, 'danh sách vẫn sắp theo điểm');
console.log('voice-core: all assertions passed');

// Dữ liệu thật (tuỳ chọn)
const key = process.env.GEMINI_API_KEY;
if (key) {
  let token = '', all = [], pages = 0;
  do {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/voices?type=prebuilt&pageSize=1000${token ? '&pageToken=' + encodeURIComponent(token) : ''}`, { headers: { 'x-goog-api-key': key } });
    const j = await r.json();
    all.push(...(j.voices || []).map(core.slimVoice));
    token = j.next_page_token || j.nextPageToken || '';
  } while (token && ++pages < 10);
  const r = core.rankVoices(all.filter((v) => v.classic || ['vi-VN', 'ja-JP'].includes(v.lang)));
  for (const k of ['vi', 'ja', 'multi']) {
    console.log(`\n== ${k} (${(r[k] || []).length} giọng) — top 5`);
    for (const v of (r[k] || []).slice(0, 5)) console.log(`${v.rec ? '★' : ' '} ${String(v.score).padStart(3)}  ${v.id.padEnd(28)} ${v.gender}/${v.pitch}  ${v.persona} — ${core.cleanDesc(v.desc).slice(0, 90)}`);
  }
}
