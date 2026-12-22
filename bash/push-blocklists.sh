#!/usr/bin/env bash
set -euo pipefail

readonly title="$1"
cd "$(dirname "${BASH_SOURCE[0]}")/../blocklists"

git pull --ff-only origin blocklists

paths=(templates/ cache/)
# CI does not check out generated/, so it is missing when no list was regenerated
if [[ -d generated ]]; then
  paths+=(generated/)
fi
git add --sparse "${paths[@]}"

# Rename detection and the commit summary would download the old generated files from GitHub
changed_files=$(git diff --cached --name-only --no-renames | grep -v '^cache/' || true)
if [[ -z "$changed_files" ]]; then
  echo "Canceled. No changes outside cache/ to commit."
  exit 0
fi

file_count=$(wc -l <<< "$changed_files")
printf '%s [%s files] - %s\n\n%s\n' "$title" "$file_count" "$(date -u '+%Y-%m-%d %H:%M:%S UTC')" "$changed_files" | git commit --quiet --file=-
git push origin blocklists
