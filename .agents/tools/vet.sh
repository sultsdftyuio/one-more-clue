#!/bin/bash
# Downloads only the text files of each repo, into its own folder, and scans them. Nothing in them is run.
#
#   bash .agents/tools/vet.sh owner/repo [owner/repo ...]
#
# Prints what each repo contains and any risky patterns, then the folder to read from.
HERE=$(cd "$(dirname "$0")" && pwd)
OUT=$(mktemp -d)
export GIT_LFS_SKIP_SMUDGE=1 GIT_TERMINAL_PROMPT=0
for repo in "$@"; do
  folder="$OUT/$(echo "$repo" | tr '/' '_')"
  git -c core.symlinks=false clone -q --depth 1 --filter=blob:none --sparse "https://github.com/$repo" "$folder" || { echo "FAILED $repo"; continue; }
  git -C "$folder" sparse-checkout set --no-cone '/**/*.md' '/**/*.py' '/**/*.sh' '/**/*.js' '/**/*.mjs' '/**/*.ts' '/**/*.json' '/**/*.yml' '/**/*.yaml' '/**/*.txt' '/**/*.cmd' 2>/dev/null
done
python -I "$HERE/scan_skills.py" "$OUT"
echo
echo "Downloaded to: $OUT"
echo "List a repo's skills: python -I $HERE/list_skills.py $OUT <folder>"
