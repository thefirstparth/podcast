#!/usr/bin/env bash
# After a live episode: commit what was said (ledger/) to the branch, then the feed and the site to gh-pages (GitHub
# Pages). Run from the repository root on the runner, after engine/episode.mjs wrote .out/site.
set -e
git config user.name "episode"
git config user.email "episode@users.noreply.github.com"
git add ledger
git commit -m "Episode $(TZ=Asia/Kolkata date +%Y-%m-%d): what was said" || echo "nothing new"
git pull --rebase origin "${GITHUB_REF_NAME}" && git push origin "HEAD:${GITHUB_REF_NAME}"
cp -r .out/site /tmp/site && { [ -f cover.jpg ] && cp cover.jpg /tmp/site/ || true; }
rm -rf .out
git fetch origin gh-pages || true
if git rev-parse --verify origin/gh-pages >/dev/null 2>&1; then git checkout -B gh-pages origin/gh-pages; else git checkout --orphan gh-pages; fi
git rm -rq --cached . 2>/dev/null || true
find . -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -r /tmp/site/. .
git add -A && git commit -m "Feed $(TZ=Asia/Kolkata date +%Y-%m-%d)" && git push origin gh-pages
