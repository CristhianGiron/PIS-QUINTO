#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "$0")/common.sh"
release=${1:?Indique la versión preparada por build.sh}
[[ "$release" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || exit 2
bash "$DEPLOY_TOOLS/stage.sh" "$release"
remote "bash -s -- $release" <<'REMOTE'
set -euo pipefail
root="$HOME/sgp-pc01"
exec bash "$root/releases/$1/ops/activate.sh" "$1"
REMOTE
