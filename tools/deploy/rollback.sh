#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "$0")/common.sh"
remote 'bash -s' <<'REMOTE'
set -euo pipefail
root="$HOME/sgp-pc01"
previous=$(cat "$root/previous")
[[ "$previous" =~ ^releases/([A-Za-z0-9][A-Za-z0-9._-]*)$ ]] || exit 2
exec bash "$root/$previous/ops/activate.sh" "${BASH_REMATCH[1]}"
REMOTE
