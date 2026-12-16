// Kiểm tra khối // <shot-core> trong app.js (thuần, không DOM): kích thước ảnh chụp, lọc URL ảnh, prompt + đọc mô tả màn hình.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const m = src.match(/\/\/ <shot-core>([\s\S]*?)\/\/ <\/shot-core>/);
if (!m) { console.error('shot-core block not found in app.js'); process.exit(1); }
const core = new Function(`${m[1]}; return { shotSize, shotUrlOk, shotNotes, buildShotPrompt, parseShotNote, SHOT_MAX_SIDE };`)();

// shotSize: thu nhỏ theo cạnh dài, giữ tỉ lệ, không phóng to
assert.deepEqual(core.shotSize(2560, 1440, 1280), { w: 1280, h: 720 });
assert.deepEqual(core.shotSize(1080, 1920, 1280), { w: 720, h: 1280 });
assert.deepEqual(core.shotSize(800, 600, 1280), { w: 800, h: 600 });
assert.deepEqual(core.shotSize(0, 0, 1280), { w: 0, h: 0 });

// shotUrlOk: chỉ nhận data URL ảnh base64 (chặn javascript:, http:, svg có script)
assert.equal(core.shotUrlOk('data:image/jpeg;base64,/9j/AAQSk+Z='), true);
assert.equal(core.shotUrlOk('data:image/png;base64,iVBORw0KGgo='), true);
assert.equal(core.shotUrlOk('data:image/svg+xml;base64,PHN2Zz4='), false);
assert.equal(core.shotUrlOk('javascript:alert(1)'), false);
assert.equal(core.shotUrlOk('https://x/y.png'), false);
assert.equal(core.shotUrlOk('data:image/jpeg;base64,abc"><script>'), false);
assert.equal(core.shotUrlOk(null), false);

// shotNotes: gộp mô tả các ảnh có nội dung
assert.equal(core.shotNotes([{ note: 'Slide: Lịch nghiệm thu' }, { note: '' }, {}, { note: 'Bảng effort 120h' }]), 'Slide: Lịch nghiệm thu / Bảng effort 120h');
assert.equal(core.shotNotes(null), '');

// buildShotPrompt: ngôn ngữ đích, thuật ngữ, ngữ cảnh, quy ước NONE
const p = core.buildShotPrompt({ targetLabel: 'tiếng Việt', glossary: 'Project glossary: 検収 → nghiệm thu.', context: 'Họp dự án Hayabusa' });
assert.match(p, /tiếng Việt/);
assert.match(p, /検収 → nghiệm thu/);
assert.match(p, /Hayabusa/);
assert.match(p, /NONE/);
assert.doesNotMatch(core.buildShotPrompt({ targetLabel: 'English' }), /Meeting context/);

// parseShotNote: bỏ rào code/nháy, NONE → rỗng, gộp dòng, cắt độ dài
assert.equal(core.parseShotNote('  Slide "Lịch nghiệm thu": dời sang 12/20.\n'), 'Slide "Lịch nghiệm thu": dời sang 12/20.');
assert.equal(core.parseShotNote('NONE'), '');
assert.equal(core.parseShotNote('none.'), '');
assert.equal(core.parseShotNote('```\nBảng effort\n- A: 10h\n```'), 'Bảng effort · - A: 10h');
assert.equal(core.parseShotNote('"Tiêu đề"'), 'Tiêu đề');
assert.ok(core.parseShotNote('x'.repeat(2000)).length <= 400);
assert.equal(core.parseShotNote(''), '');

console.log('shot-core: all assertions passed');
