#!/usr/bin/env bash
# Work with the GitHub Project board.
#   board.sh ready                 List tasks in the Ready column
#   board.sh get <issue>           Show the status of an issue
#   board.sh set <issue> <status>  Add the issue to the board if needed, then set its status
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=/dev/null
source "$root/.claude/project.env"

die() { echo "Error: $*" >&2; exit 1; }

command -v gh >/dev/null || die "GitHub CLI (gh) is not installed."
[[ -n "${PROJECT_OWNER:-}" && -n "${PROJECT_NUMBER:-}" ]] ||
  die "set PROJECT_OWNER and PROJECT_NUMBER in .claude/project.env."

need_issue() { [[ "${1:-}" =~ ^[0-9]+$ ]] || die "an issue number is required, for example: 42."; }

case "${1:-}" in
  ready)
    gh project item-list "$PROJECT_NUMBER" --owner "$PROJECT_OWNER" --query "status:Ready"
    ;;
  get)
    need_issue "${2:-}"
    gh issue view "$2" --json projectItems \
      --jq '.projectItems[] | "\(.title): \(.status.name // "no status")"'
    ;;
  set)
    need_issue "${2:-}"
    case "${3:-}" in
      "Backlog"|"Ready"|"In Progress"|"In Review"|"Done") ;;
      *) die "status must be one of: Backlog, Ready, In Progress, In Review, Done." ;;
    esac
    help="$(gh project item-edit --help 2>&1 || true)"
    [[ "$help" == *"--value"* ]] || die "this version of gh is too old. Please upgrade GitHub CLI."
    url="$(gh issue view "$2" --json url --jq .url)"
    gh project item-add "$PROJECT_NUMBER" --owner "$PROJECT_OWNER" --url "$url" >/dev/null
    gh project item-edit "$PROJECT_NUMBER" --owner "$PROJECT_OWNER" --url "$url" \
      --field Status --value "$3" >/dev/null
    echo "#$2 -> $3"
    ;;
  *)
    die "usage: board.sh ready | get <issue> | set <issue> <status>"
    ;;
esac