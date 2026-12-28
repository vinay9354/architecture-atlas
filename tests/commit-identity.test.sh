#!/usr/bin/env bash
# Tests scripts/check-commit-identity.sh and the Git hooks in a temporary repository.
set -euo pipefail
source_root="$(cd "$(dirname "$0")/.." && pwd)"
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
export GIT_CONFIG_GLOBAL="$work/global" GIT_CONFIG_NOSYSTEM=1
unset GIT_AUTHOR_NAME GIT_AUTHOR_EMAIL GIT_COMMITTER_NAME GIT_COMMITTER_EMAIL 2>/dev/null || true
good="86845057+vinay9354@users.noreply.github.com"; wrong="vinay@example.com"

git init -q -b main "$work/repo"; cd "$work/repo"
mkdir -p .github; cp -R "$source_root/scripts" "$source_root/.githooks" .
cp "$source_root/.github/commit-identities.txt" .github/
git config core.hooksPath .githooks; git config user.name tester
check="scripts/check-commit-identity.sh"
pass=0; failed=0
expect() { # expect <ok|refused> <name> <command...>
  local want="$1" name="$2" got=ok; shift 2
  "$@" >/dev/null 2>&1 || got=refused
  if [ "$got" = "$want" ]; then pass=$((pass + 1)); else failed=$((failed + 1)); echo "FAIL: $name (wanted $want, got $got)"; fi
}
commit() { git commit -q --allow-empty "$@"; }

git config user.email "$good"
expect ok      "allowed identity commits" commit -m "Good commit"
expect refused "AI co-author line" commit -m "Change" -m "Co-Authored-By: Claude <noreply@anthropic.com>"
expect ok      "human co-author line" commit -m "Change" -m "Co-authored-by: Ana <ana@example.com>"
expect refused "wrong author on an allowed committer" commit --author "X <$wrong>" -m "Change"
expect ok      "history is clean so far" "$check" range HEAD

git config user.email "$wrong"
expect refused "wrong local identity" commit -m "Bad commit"
git config --unset user.email; git config --global user.email "$wrong"
expect refused "wrong global identity in a clone with no local one" commit -m "Bad commit"

git init -q --bare "$work/remote.git"; git remote add origin "$work/remote.git"
git config user.email "$good"
git -c user.name=Ana -c user.email=ana@example.com commit -q --allow-empty --no-verify -m "By a contributor"
expect ok      "contributor commit in CI" "$check" range HEAD
expect ok      "push of clean history" git push -q origin main
git -c user.email="$wrong" commit -q --allow-empty --no-verify -m "Bypassed the commit hook"
expect refused "push of a commit that bypassed the hook" git push -q origin main
expect refused "CI range check finds it" "$check" range HEAD

echo "commit identity tests: $pass passed, $failed failed"; [ "$failed" -eq 0 ]
