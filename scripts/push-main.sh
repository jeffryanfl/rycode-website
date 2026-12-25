#!/usr/bin/env bash
# Ship a daily data commit. Pushes HEAD to a data/ branch; the "Land data"
# workflow builds it and moves main. Waits until main has the commit.
#
# Only the feeds in scripts/data-feeds.txt can ship this way. Anything else
# needs a pull request and Jeffrey's yes.
#
# Exit 0: on main (or nothing to ship). Exit 1: did not land. Exit 2: not data.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

WAIT_SECONDS="${SHIP_WAIT_SECONDS:-420}"
POLL_SECONDS="${SHIP_POLL_SECONDS:-15}"

if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "FAIL: uncommitted changes. Commit them, then run this again." >&2
  git status --short --untracked-files=no >&2
  exit 1
fi

git fetch --quiet origin main
FILES="$(git diff --name-only origin/main...HEAD)"
if [ -z "$FILES" ]; then
  echo "Nothing to ship: main already has this commit."
  exit 0
fi

OTHER="$(printf '%s\n' "$FILES" | grep -vxFf scripts/data-feeds.txt || true)"
if [ -n "$OTHER" ]; then
  echo "STOP: these files are not daily data, so they need a pull request:" >&2
  printf '  %s\n' $OTHER >&2
  exit 2
fi

SHA="$(git rev-parse HEAD)"
BRANCH="data/ship-$(date -u +%Y%m%d-%H%M%S)-${SHA:0:7}"
echo "Pushing ${SHA:0:7} to ${BRANCH}"
git push origin "HEAD:refs/heads/${BRANCH}"

DEADLINE=$(( $(date +%s) + WAIT_SECONDS ))
while [ "$(date +%s)" -lt "$DEADLINE" ]; do
  sleep "$POLL_SECONDS"
  git fetch --quiet origin main
  if git merge-base --is-ancestor "$SHA" origin/main; then
    echo "Shipped: ${SHA:0:7} is on main."
    exit 0
  fi
done
echo "FAIL: ${SHA:0:7} is on ${BRANCH} but not on main. See the Land data run in GitHub Actions." >&2
exit 1
