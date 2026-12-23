#!/bin/bash
# Publish a folder to the live site (the gh-pages branch of the personal repo).
# Usage: scripts/deploy.sh [folder]     default folder: coming-soon
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="${1:-coming-soon}"
cd "$ROOT"
[ -f "$SRC/index.html" ] || { echo "No index.html in $SRC, nothing published."; exit 1; }

# Safety: a page that carries a sealed security policy must match it, or browsers would block its script.
for PAGE in "$SRC"/*.html; do
  if grep -q 'http-equiv="Content-Security-Policy"' "$PAGE"; then node "$ROOT/scripts/seal-csp.mjs" --check "$PAGE"; fi
done

# Safety: this project only ever publishes with the personal identity and the personal repo.
EMAIL="$(git config --local user.email || true)"
REMOTE="$(git remote get-url origin)"
case "$EMAIL" in *+Mayankpal10@users.noreply.github.com) ;; *) echo "Refusing to publish: git identity here is '$EMAIL'."; exit 1 ;; esac
case "$REMOTE" in git@github.com:Mayankpal10/*) ;; *) echo "Refusing to publish: remote is '$REMOTE'."; exit 1 ;; esac

TMP="$ROOT/.deploy-tmp"
rm -rf "$TMP"; mkdir -p "$TMP"
trap 'rm -rf "$TMP"' EXIT
cp -R "$SRC"/. "$TMP"/
echo "mayankpal.com" > "$TMP/CNAME"
touch "$TMP/.nojekyll"

cd "$TMP"
git init -q -b gh-pages
git config user.name "$(git -C "$ROOT" config --local user.name)"
git config user.email "$EMAIL"
git config core.sshCommand "$(git -C "$ROOT" config --local core.sshCommand)"
git add -A
git commit -q -m "Publish $(date -u +%Y-%m-%dT%H:%MZ)

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
git push -q -f "$REMOTE" gh-pages
echo "Published '$SRC' to the live site."
