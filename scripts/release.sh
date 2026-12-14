#!/usr/bin/env bash
# Phát hành 2 bước (chạy trong Git Bash, trên máy có khoá ký CaptionTranslatorRelease):
#   npm run release -- 0.15.0            # CHUẨN BỊ (chỉ trong máy): kiểm tra, bump, CHANGELOG, test, commit, tag, zip, ký
#   npm run release -- 0.15.0 --publish  # PHÁT HÀNH (ra ngoài): push main + tag, tạo GitHub release kèm zip + .sig
# Bước chuẩn bị huỷ được: git tag -d vX.Y.Z && git reset --hard HEAD~1
# CHANGELOG.md phải có mục "## Chưa phát hành" ghi các thay đổi.
set -euo pipefail

die() { echo "release: $*" >&2; exit 1; }

V="${1:-}"
MODE="${2:-}"
[[ "$V" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "cần phiên bản dạng X.Y.Z (vd: npm run release -- 0.15.0)"
[[ -z "$MODE" || "$MODE" == "--publish" ]] || die "tham số lạ: $MODE"

cd "$(dirname "$0")/.."
TAG="v$V"
FILES=(manifest.json panel.html app.js LICENSE NOTICE)
OUT="${TMPDIR:-/tmp}/caption-translator-release"
ZIP="$OUT/caption-translator-$TAG.zip"
NOTES="$OUT/notes-$TAG.md"
OWNER="nhim411"

check_gh() {
  gh auth status 2>&1 | grep -A1 "$OWNER" | grep -q "Active account: true" || die "gh chưa active tài khoản $OWNER (gh auth switch -u $OWNER)"
}

verify_zip() {
  local n ver
  n=$(unzip -Z1 "$ZIP" | wc -l | tr -d ' ')
  [[ "$n" == "${#FILES[@]}" ]] || die "zip có $n file, cần ${#FILES[@]}"
  ver=$(unzip -p "$ZIP" manifest.json | sed -n 's/.*"version": *"\([^"]*\)".*/\1/p')
  [[ "$ver" == "$V" ]] || die "manifest trong zip là $ver, cần $V"
  [[ -s "$ZIP.sig" ]] || die "thiếu chữ ký $ZIP.sig"
}

prepare() {
  [[ "$(git branch --show-current)" == "main" ]] || die "phải ở nhánh main"
  [[ -z "$(git status --porcelain)" ]] || die "cây làm việc chưa sạch (commit trước)"
  git rev-parse -q --verify "refs/tags/$TAG" >/dev/null && die "tag $TAG đã có"
  grep -q '^## Chưa phát hành$' CHANGELOG.md || die "CHANGELOG.md thiếu mục '## Chưa phát hành'"
  check_gh

  sed -i -E "s/\"version\": \"[0-9.]+\"/\"version\": \"$V\"/" manifest.json
  sed -i "s/^## Chưa phát hành$/## $V — $(date +%F)/" CHANGELOG.md
  npm test
  git add manifest.json CHANGELOG.md
  git commit -q -m "chore: release $TAG"
  git tag "$TAG"

  mkdir -p "$OUT"
  rm -f "$ZIP" "$ZIP.sig"
  git archive --format=zip -o "$ZIP" "$TAG" "${FILES[@]}"
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/sign-release.ps1 -Zip "$(cygpath -w "$ZIP")"
  verify_zip
  awk -v h="## $V" 'index($0,h)==1{f=1;next} /^## /{if(f)exit} f' CHANGELOG.md > "$NOTES"

  echo
  echo "Đã chuẩn bị $TAG (commit + tag trong máy, zip đã ký): $ZIP"
  echo "Ghi chú phát hành:"; cat "$NOTES"
  echo "Phát hành: npm run release -- $V --publish"
  echo "Huỷ:       git tag -d $TAG && git reset --hard HEAD~1"
}

publish() {
  git rev-parse -q --verify "refs/tags/$TAG" >/dev/null || die "chưa có tag $TAG (chạy bước chuẩn bị trước)"
  [[ -f "$ZIP" && -f "$NOTES" ]] || die "thiếu $ZIP hoặc ghi chú (chạy lại bước chuẩn bị)"
  verify_zip
  check_gh
  git push -q origin main "$TAG"
  gh release create "$TAG" "$ZIP" "$ZIP.sig" -t "$TAG" -F "$NOTES" --latest
}

if [[ "$MODE" == "--publish" ]]; then publish; else prepare; fi
