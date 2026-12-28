#!/usr/bin/env bash
# Refuses commits made with an unexpected identity, or that credit an AI tool as a co-author.
#   check-commit-identity.sh pending             identity Git would use for the next commit
#   check-commit-identity.sh message <file>      co-author lines in a commit message
#   check-commit-identity.sh range <rev-args...> commits that already exist (CI and pre-push)
set -euo pipefail
root="$(git rev-parse --show-toplevel)"
allowed="$root/.github/commit-identities.txt"

is_allowed() { grep -v '^#' "$allowed" | grep -qixF -- "$1"; }
ai_coauthor() { grep -qiE '^co-authored-by:.*(noreply@anthropic\.com|\[bot\]|copilot|chatgpt)'; }

case "${1:-}" in
  pending)
    for var in GIT_AUTHOR_IDENT GIT_COMMITTER_IDENT; do
      email="$(git var "$var" | sed -E 's/.*<([^>]*)>.*/\1/')"
      if ! is_allowed "$email"; then
        echo "Refused: $var uses <$email>, which is not in .github/commit-identities.txt." >&2
        echo "Set this repository's identity: git config user.email <allowed address>" >&2
        exit 1
      fi
    done ;;
  message)
    if ai_coauthor < "$2"; then
      echo "Refused: the message credits an AI tool as co-author. AI help is disclosed in README.md." >&2
      exit 1
    fi ;;
  range)
    shift; bad=0; count=0
    commits="$(git rev-list "$@")"
    for sha in $commits; do
      count=$((count + 1))
      for email in $(git show -s --format='%ae %ce' "$sha"); do
        is_allowed "$email" || { echo "Commit ${sha:0:9}: <$email> is not an allowed identity." >&2; bad=1; }
      done
      if git show -s --format=%B "$sha" | ai_coauthor; then
        echo "Commit ${sha:0:9}: credits an AI tool as co-author." >&2; bad=1
      fi
    done
    [ "$bad" -eq 0 ] || exit 1
    echo "Commit identity: $count commit(s) checked." ;;
  *) sed -n '2,5p' "$0" >&2; exit 2 ;;
esac
