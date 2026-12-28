#!/usr/bin/env bash
# Refuses commits that the maintainer makes with a wrong identity, or that credit an AI tool as a co-author.
# Commits by other people pass in CI.
#   check-commit-identity.sh pending             identity Git would use for the next commit
#   check-commit-identity.sh message <file>      co-author lines in a commit message
#   check-commit-identity.sh range <rev-args...> commits that already exist (CI and pre-push)
set -euo pipefail
root="$(git rev-parse --show-toplevel)"
allowed="$root/.github/commit-identities.txt"

# The maintainer's name or address appears in it, so the address must be one of the allowed ones.
is_maintainer() { grep -qi 'vinay' <<< "$1"; }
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
      while IFS=$'\t' read -r name email; do
        if is_maintainer "$name $email" && ! is_allowed "$email"; then
          echo "Commit ${sha:0:9}: the maintainer used an address that is not allowed." >&2; bad=1
        fi
      done < <(git show -s --format='%an%x09%ae%n%cn%x09%ce' "$sha")
      if git show -s --format=%B "$sha" | ai_coauthor; then
        echo "Commit ${sha:0:9}: credits an AI tool as co-author." >&2; bad=1
      fi
    done
    [ "$bad" -eq 0 ] || exit 1
    echo "Commit identity: $count commit(s) checked." ;;
  *) sed -n '2,6p' "$0" >&2; exit 2 ;;
esac
