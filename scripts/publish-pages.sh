#!/bin/bash
# Run from the working copy after gh auth login. Only the named Pages site may be published.
set -euo pipefail
cd "$(dirname "$0")/.."
owner=lawhayee-bit
repo="$owner/$owner.github.io"
url="https://$owner.github.io"
api="repos/$repo"
fail() { printf '%s\n' "$*" >&2; exit 1; }

command -v gh >/dev/null || fail "Install the GitHub CLI with brew install gh."
login=$(gh api user --jq .login)
[[ "$login" == "$owner" ]] || fail "Sign in as $owner with gh auth login -h github.com -p https --web -s workflow."
[[ "$(git branch --show-current)" == main ]] || fail "Run on main."
git diff --quiet HEAD -- || fail "Commit your tracked changes before publishing."
[[ "$(git remote get-url --push pages)" == "https://github.com/$repo.git" ]] || fail "Check the pages remote."
commit=$(git rev-parse HEAD)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# Distinguish 404 from connectivity, authentication and rate-limit errors.
exists() {
  if gh api "$1" > /dev/null 2>"$tmp/error"; then return 0; fi
  if grep -q 'HTTP 404' "$tmp/error"; then return 1; fi
  cat "$tmp/error" >&2
  fail "GitHub API request failed."
}
if ! exists "$api"; then
  gh repo create "$repo" --public
fi
[[ "$(gh api "$api" --jq '.full_name')" == "$repo" ]] || fail "Repository redirected. Check the destination."
[[ "$(gh api "$api" --jq '.permissions.admin')" == true ]] || fail "Pages administration rights are required."
if exists "$api/pages"; then
  [[ "$(gh api "$api/pages" --jq '.build_type')" == workflow ]] ||
    gh api -X PUT "$api/pages" -f build_type=workflow --silent
else
  gh api -X POST "$api/pages" -f build_type=workflow --silent
fi
# Normal fast-forward push only. Never force or fall back to the old origin.
git push pages "$commit:refs/heads/main"
run_id=""
for i in {1..15}; do
  run_id=$(gh run list -R "$repo" --workflow pages.yml --commit "$commit" --limit 1 --json databaseId --jq '.[0].databaseId // empty' 2>/dev/null || true)
  [[ -z "$run_id" ]] || break
  sleep 3
done
if [[ -z "$run_id" ]]; then
  gh workflow run pages.yml --ref main -R "$repo"
  for i in {1..15}; do
    sleep 3
    run_id=$(gh run list -R "$repo" --workflow pages.yml --commit "$commit" --limit 1 --json databaseId --jq '.[0].databaseId // empty')
    [[ -z "$run_id" ]] || break
  done
fi
[[ -n "$run_id" ]] || fail "No workflow run found. Check https://github.com/$repo/actions"
gh run watch "$run_id" --exit-status -R "$repo"
verify_release() {
  local path
  while IFS= read -r path; do
    curl --fail --silent --show-error --max-time 25 "$url/$path?rev=$commit" -o "$tmp/live" || return 1
    git show "$commit:$path" > "$tmp/expected" || return 1
    cmp -s "$tmp/expected" "$tmp/live" || return 1
  done < <(git ls-files index.html ink.html styles.css ink.css app.js data.js assets)
  curl --fail --silent --show-error --max-time 25 "$url/?rev=$commit" -o "$tmp/live" || return 1
  git show "$commit:index.html" > "$tmp/expected"
  cmp -s "$tmp/expected" "$tmp/live"
}
for attempt in {1..8}; do
  if verify_release; then
    printf 'Verified %s/ at %s\n' "$url" "$commit"
    exit 0
  fi
  sleep 8
done
fail "The public files have not yet matched the local commit. Check $url/ and the Pages deployment."
