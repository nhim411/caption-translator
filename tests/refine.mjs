// Kiểm tra khối // <refine-core> trong app.js (thuần, không DOM): rà soát transcript theo thuật ngữ + gợi ý thuật ngữ.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const m = src.match(/\/\/ <refine-core>([\s\S]*?)\/\/ <\/refine-core>/);
if (!m) { console.error('refine-core block not found in app.js'); process.exit(1); }
const core = new Function(`${m[1]}; return { refineBatches, buildRefinePrompt, parseRefine, applyRefine, diffMid, buildSuggestPrompt, parseSuggest, suggestSample, REFINE_BATCH_LINES };`)();

// refineBatches: bỏ dòng trống, gộp xuống dòng, giữ chỉ số gốc, chia theo số dòng và số ký tự
const caps = [
  { o: '検収は来週です', t: 'Kiểm tra vào tuần sau' },
  { o: '', t: '' },
  { o: 'ブリッジ\nSEに展開します', t: 'Sẽ triển khai cho BrSE' },
  { o: 'はい', t: 'Vâng' },
];
const b1 = core.refineBatches(caps, 2, 10000);
assert.deepEqual(b1, [
  [{ i: 0, o: '検収は来週です', t: 'Kiểm tra vào tuần sau' }, { i: 2, o: 'ブリッジ SEに展開します', t: 'Sẽ triển khai cho BrSE' }],
  [{ i: 3, o: 'はい', t: 'Vâng' }],
]);
assert.equal(core.refineBatches(caps, 40, 30).length, 3, 'chia theo số ký tự');
assert.deepEqual(core.refineBatches([], 40, 100), []);

// buildRefinePrompt: có chỉ dẫn thuật ngữ, ngữ cảnh, ngôn ngữ đích và dữ liệu JSON
const pr = core.buildRefinePrompt(b1[0], { glossary: 'Project glossary: 検収 → nghiệm thu.', context: 'Họp dự án ABC', targetLabel: 'tiếng Việt' });
assert.match(pr, /検収 → nghiệm thu/);
assert.match(pr, /Họp dự án ABC/);
assert.match(pr, /tiếng Việt/);
assert.match(pr, /"fixes"/);
assert.ok(pr.includes(JSON.stringify(b1[0])));
assert.doesNotMatch(core.buildRefinePrompt(b1[0], { targetLabel: 'English' }), /Meeting context/);

// parseRefine: chỉ nhận sửa hợp lệ trong lô, khác bản cũ, độ dài hợp lý
const out = JSON.stringify({ fixes: [
  { i: 0, t: 'Nghiệm thu vào tuần sau', why: '検収 = nghiệm thu' },
  { i: 2, o: 'ブリッジSEに展開します', t: 'Sẽ chia sẻ cho BrSE' },
  { i: 3, o: 'はい', t: 'Vâng' },                     // không đổi → bỏ
  { i: 1, t: 'x' },                                   // không thuộc lô → bỏ
  { i: 0, o: '' },                                    // rỗng → bỏ (giữ sửa trước của i=0)
  { i: 2, t: 'a'.repeat(400) },                       // dài bất thường → bỏ
  { i: '3', t: 'Ừ' },                                 // i dạng chuỗi số vẫn nhận
]}) ;
const fx = core.parseRefine('```json\n' + out + '\n```', [...b1[0], ...b1[1]]);
assert.deepEqual(fx, [
  { i: 0, t: 'Nghiệm thu vào tuần sau', why: '検収 = nghiệm thu' },
  { i: 2, o: 'ブリッジSEに展開します', t: 'Sẽ chia sẻ cho BrSE', why: '' },
  { i: 3, t: 'Ừ', why: '' },
]);
assert.deepEqual(core.parseRefine('không phải JSON', b1[0]), []);
assert.deepEqual(core.parseRefine('{"fixes":"x"}', b1[0]), []);
// dòng dịch trống thì không tự bịa bản dịch
assert.deepEqual(core.parseRefine('{"fixes":[{"i":0,"t":"Xin chào"}]}', [{ i: 0, o: 'こんにちは', t: '' }]), []);

// keep: không cho sửa câu gốc làm mất thuật ngữ vốn đã nghe đúng (展開 → 共有), vẫn nhận sửa bản dịch
const kb = [{ i: 0, o: '仕様書を展開済みです', t: 'Đã triển khai spec' }, { i: 1, o: '検証は再来週', t: 'Kiểm chứng vào tuần sau nữa' }];
assert.deepEqual(core.parseRefine(JSON.stringify({ fixes: [
  { i: 0, o: '仕様書を共有済みです', t: 'Đã chia sẻ spec' },
  { i: 1, o: '検収は再来週', t: 'Nghiệm thu vào tuần sau nữa' },
]}), kb, ['展開', '共有', '検収']), [
  { i: 0, t: 'Đã chia sẻ spec', why: '' },
  { i: 1, o: '検収は再来週', t: 'Nghiệm thu vào tuần sau nữa', why: '' },
]);

// applyRefine: trả mảng mới, không sửa mảng cũ
const before = JSON.stringify(caps);
const applied = core.applyRefine(caps, fx);
assert.equal(JSON.stringify(caps), before, 'không mutate');
assert.equal(applied[0].t, 'Nghiệm thu vào tuần sau');
assert.equal(applied[0].o, '検収は来週です');
assert.equal(applied[2].o, 'ブリッジSEに展開します');
assert.equal(applied[1], caps[1], 'dòng không sửa giữ nguyên đối tượng');

// diffMid: phần chung đầu/cuối + đoạn đổi
assert.deepEqual(core.diffMid('Kiểm tra vào tuần sau', 'Nghiệm thu vào tuần sau'), { pre: '', del: 'Kiểm tra', ins: 'Nghiệm thu', post: ' vào tuần sau' });
assert.deepEqual(core.diffMid('abc', 'abc'), { pre: 'abc', del: '', ins: '', post: '' });
assert.deepEqual(core.diffMid('検証は来週', '検収は来週'), { pre: '検', del: '証', ins: '収', post: 'は来週' });

// suggestSample: giữ trong giới hạn ký tự, lấy rải đều
const many = Array.from({ length: 100 }, (_, k) => ({ o: 'câu số ' + k, t: '' }));
const sample = core.suggestSample(many, 200);
assert.ok(sample.length <= 200 + 20, 'gần giới hạn');
assert.match(sample, /câu số 0\b/);
assert.match(sample, /câu số 9\d/, 'lấy cả đoạn cuối');
assert.equal(core.suggestSample([{ o: 'a', t: 'b' }], 1000), 'a ⟶ b');

// buildSuggestPrompt: liệt kê thuật ngữ đã có để model bỏ qua
const sp = core.buildSuggestPrompt(caps, { existing: [{ s: '展開', t: 'chia sẻ' }], targetLabel: 'tiếng Việt', context: '' });
assert.match(sp, /展開/);
assert.match(sp, /"terms"/);
assert.match(sp, /検収は来週です/);

// parseSuggest: lọc trùng với bộ đã có (không phân biệt hoa/thường, độ rộng ký tự), đánh dấu từ không thấy trong transcript
const sug = core.parseSuggest(JSON.stringify({ terms: [
  { s: '検収', t: 'nghiệm thu', note: '' },
  { s: '展開', t: 'chia sẻ' },                      // đã có → bỏ
  { s: 'ＡＢＣ', t: 'ABC' },                         // đã có "abc" sau NFKC/lower → bỏ
  { s: 'ハヤブサ', t: 'Hayabusa', note: 'tên dự án' }, // không có trong transcript → seen=false
  { s: '検収', t: 'trùng' },                          // trùng trong kết quả → bỏ
  { s: '', t: 'x' }, { s: 'y' }, 'rác',
  { s: 'x'.repeat(100), t: 'quá dài' },
]}), { existing: [{ s: '展開' }, { s: 'abc' }], source: '検収は来週です' });
assert.deepEqual(sug, [
  { s: '検収', t: 'nghiệm thu', note: '', seen: true },
  { s: 'ハヤブサ', t: 'Hayabusa', note: 'tên dự án', seen: false },
]);
assert.deepEqual(core.parseSuggest('???', { existing: [], source: '' }), []);

console.log('refine-core: all assertions passed');
