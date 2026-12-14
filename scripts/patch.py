#!/usr/bin/env python3
"""Sửa file lớn (app.js, panel.html) bằng các khối SEARCH/REPLACE, kiểm khớp đúng 1 lần.

Dùng:
  python scripts/patch.py <file> <patch.txt>          # áp dụng các khối
  python scripts/patch.py <file> -                     # đọc khối từ stdin (heredoc 'EOF')
  python scripts/patch.py app.js --i18n keys.json      # thêm khóa i18n vào 3 dict vi/en/ja

Định dạng khối (lặp lại được; chữ được khớp nguyên văn, không cần escape "\\u...."):
  <<<<<<< SEARCH
  văn bản cũ
  =======
  văn bản mới
  >>>>>>> REPLACE

Mọi khối được kiểm trước khi ghi: một khối không khớp (hoặc khớp > 1 lần) → không ghi gì.
Sau khi ghi app.js tự chạy `node --check` (lỗi → khôi phục file gốc).
i18n: keys.json = {"khoa": ["vi", "en", "ja"], ...}; chèn sau dòng "settings.keepTechTerms": của mỗi dict,
chuỗi được escape \\uXXXX như phần còn lại của bundle.
"""
import json
import re
import subprocess
import sys

BLOCK_RE = re.compile(r"^<<<<<<< SEARCH\n(.*?)\n=======\n(.*?)\n?>>>>>>> REPLACE$", re.S | re.M)
I18N_ANCHOR = '"settings.keepTechTerms":'
I18N_DICTS = 3  # vi, en, ja


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def write(path, text):
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def apply_blocks(src, patch):
    blocks = BLOCK_RE.findall(patch)
    if not blocks:
        sys.exit("patch: không thấy khối SEARCH/REPLACE nào")
    for n, (old, _new) in enumerate(blocks, 1):
        count = src.count(old)
        if count != 1:
            sys.exit(f"patch: khối {n} khớp {count} lần (cần đúng 1):\n{old[:200]}")
    for old, new in blocks:
        src = src.replace(old, new, 1)
    return src, len(blocks)


def add_i18n(src, keys):
    parts = src.split(I18N_ANCHOR)
    if len(parts) != I18N_DICTS + 1:
        sys.exit(f"i18n: '{I18N_ANCHOR}' xuất hiện {len(parts) - 1} lần (cần {I18N_DICTS})")
    for k, vals in keys.items():
        if not (isinstance(vals, list) and len(vals) == I18N_DICTS):
            sys.exit(f"i18n: '{k}' cần đúng 3 bản dịch [vi, en, ja]")
        if f'"{k}":' in src:
            sys.exit(f"i18n: khóa '{k}' đã có")
    out = parts[0]
    for d in range(I18N_DICTS):
        rest = parts[d + 1]
        nl = rest.index("\n") + 1
        ins = "".join(f'      "{k}": {json.dumps(v[d], ensure_ascii=True)},\n' for k, v in keys.items())
        out += I18N_ANCHOR + rest[:nl] + ins + rest[nl:]
    return out, len(keys)


def main():
    for stream in (sys.stdin, sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8")
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    path = sys.argv[1]
    src = read(path)
    if sys.argv[2] == "--i18n":
        out, n = add_i18n(src, json.loads(read(sys.argv[3])))
        what = f"{n} khóa i18n × 3 dict"
    else:
        patch = sys.stdin.read() if sys.argv[2] == "-" else read(sys.argv[2])
        out, n = apply_blocks(src, patch.replace("\r\n", "\n"))
        what = f"{n} khối"
    write(path, out)
    print(f"patch: {path} — đã áp dụng {what}")
    if path.endswith(".js"):
        r = subprocess.run(["node", "--check", path], capture_output=True, text=True)
        if r.returncode:
            write(path, src)
            sys.exit("patch: node --check lỗi → đã khôi phục file gốc\n" + r.stderr)
        print("patch: node --check OK")


if __name__ == "__main__":
    main()
