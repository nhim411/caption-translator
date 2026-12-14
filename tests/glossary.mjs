// Kiểm tra khối // <glossary-core> trong app.js (thuần, không DOM): đọc bộ thuật ngữ, CSV, gộp với bộ có sẵn, dựng chỉ dẫn.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const m = src.match(/\/\/ <glossary-core>([\s\S]*?)\/\/ <\/glossary-core>/);
if (!m) { console.error('glossary-core block not found in app.js'); process.exit(1); }
const core = new Function(`${m[1]}; return { parseGlossary, glossaryToCsv, glossaryToLines, builtinGlossary, glossaryInstruction, GLOSSARY_MAX_CHARS };`)();

// parseGlossary: "gốc = dịch | ghi chú", "gốc → dịch", TSV (dán từ Excel), CSV có nháy, comment, dòng trống
const p = core.parseGlossary([
  '# bộ dự án Hayabusa',
  '佐々木 = Sasaki',
  '展開 = chia sẻ | không phải triển khai',
  'ハヤブサ → dự án Hayabusa',
  '検収\tnghiệm thu\tchỉ dùng cho bàn giao',
  '"見積, 概算",ước lượng,"ghi chú ""quan trọng"""',
  '',
  'dòng sai không có dấu bằng',
  ' = thiếu gốc',
].join('\n'));
assert.deepEqual(p.terms, [
  { s: '佐々木', t: 'Sasaki', note: '' },
  { s: '展開', t: 'chia sẻ', note: 'không phải triển khai' },
  { s: 'ハヤブサ', t: 'dự án Hayabusa', note: '' },
  { s: '検収', t: 'nghiệm thu', note: 'chỉ dùng cho bàn giao' },
  { s: '見積, 概算', t: 'ước lượng', note: 'ghi chú "quan trọng"' },
]);
assert.deepEqual(p.bad, [8, 9]);
// dòng tiêu đề CSV xuất từ Excel bị bỏ qua
assert.equal(core.parseGlossary('term,translation,note\n工数,effort,').terms.length, 1);
assert.equal(core.parseGlossary('Từ gốc,Cách dịch,Ghi chú\n工数,effort,').terms[0].s, '工数');
// trùng gốc: dòng sau thắng
assert.deepEqual(core.parseGlossary('A = 1\nA = 2').terms, [{ s: 'A', t: '2', note: '' }]);

// CSV: BOM + tiêu đề, quote đúng, đọc lại ra như cũ
const csv = core.glossaryToCsv(p.terms, ['Từ gốc', 'Cách dịch', 'Ghi chú']);
assert.ok(csv.startsWith('﻿Từ gốc,Cách dịch,Ghi chú\r\n'));
assert.ok(csv.includes('"見積, 概算",ước lượng,"ghi chú ""quan trọng"""'));
assert.deepEqual(core.parseGlossary(csv.replace(/^﻿/, '')).terms, p.terms);

// file CSV nhập vào: đọc thuần CSV, "=", "→", "|" trong ô không làm tách sai
const csvIn = core.parseGlossary('Từ gốc,Cách dịch,Ghi chú\r\n対応,xử lý,"ngữ cảnh: 対応済み = đã xử lý"\r\n検収,"a=b",x\r\nA → B,c|d,', 'csv');
assert.deepEqual(csvIn.terms, [
  { s: '対応', t: 'xử lý', note: 'ngữ cảnh: 対応済み = đã xử lý' },
  { s: '検収', t: 'a=b', note: 'x' },
  { s: 'A → B', t: 'c|d', note: '' },
]);
// lưu vào ô soạn thảo dạng TSV → đọc lại y nguyên (kể cả khi ô có = → |)
assert.deepEqual(core.parseGlossary(core.glossaryToLines(csvIn.terms)).terms, csvIn.terms);
// file TSV (Excel "Unicode text") cũng đọc được ở chế độ file
assert.equal(core.parseGlossary('工数\teffort\t\n人月\tman-month', 'csv').terms.length, 2);
// xuống dòng kiểu Mac cũ (chỉ CR)
assert.equal(core.parseGlossary('A = 1\rB = 2').terms.length, 2);
// CSV dán thẳng vào ô (không phải file) mà ô đầu có nháy vẫn là CSV
assert.equal(core.parseGlossary('"x = y",z').terms[0].s, 'x = y');

// bộ có sẵn: chỉ có cho vi/en, có các từ hay dịch sai
const vi = core.builtinGlossary('vi');
assert.ok(vi.length >= 25);
const tenkai = vi.find((x) => x.s === '展開');
assert.ok(tenkai && /chia sẻ/.test(tenkai.t) && /triển khai/.test(tenkai.note));
assert.ok(core.builtinGlossary('en').find((x) => x.s === '検収'));
assert.deepEqual(core.builtinGlossary('ko'), []);

// chỉ dẫn: rỗng khi không có từ; có đủ "gốc → dịch (ghi chú)"
assert.equal(core.glossaryInstruction([]), '');
const ins = core.glossaryInstruction(p.terms.slice(0, 2));
assert.match(ins, /佐々木 → Sasaki/);
assert.match(ins, /展開 → chia sẻ \(không phải triển khai\)/);
// hai phần: thuật ngữ dự án (ưu tiên cao nhất) và bộ chung; bộ chung bỏ từ trùng với dự án
const two = core.glossaryInstruction([{ s: '検収', t: 'nghiệm thu', note: '' }], vi);
assert.match(two, /^Project glossary \(HIGHEST priority[^:]*\): 検収 → nghiệm thu\. General IT meeting glossary/);
assert.equal((two.match(/検収 →/g) || []).length, 1);
assert.match(core.glossaryInstruction([], vi), /^General IT meeting glossary[^:]*: 展開 → /);
// // giới hạn độ dài: cắt theo từ, không cắt giữa chừng, báo số từ bị bỏ
const many = Array.from({ length: 2000 }, (_, i) => ({ s: 'term' + i, t: 'dịch ' + i, note: '' }));
const big = core.glossaryInstruction(many);
assert.ok(big.length <= core.GLOSSARY_MAX_CHARS + 80, String(big.length));
assert.match(big, /term0 → dịch 0/);
assert.match(big, /\d+ more terms omitted/);
assert.doesNotMatch(big, /term1999 →/);
console.log('glossary-core: all assertions passed');
