#!/usr/bin/env bash
# Solo transfiere. No activa servicios ni se conecta a MySQL.
set -euo pipefail
source "$(dirname "$0")/common.sh"
release=${1:?Indique la versión preparada por build.sh}
[[ "$release" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || exit 2
directory="$PROJECT_ROOT/.deploy/$release"
[[ -f "$directory/SHA256SUMS" ]] || exit 1
(cd "$directory" && sha256sum --quiet -c SHA256SUMS)
remote "bash -s -- $release" <<'REMOTE'
set -euo pipefail
[[ $(id -un) == _2627_PC01 ]] || exit 1
root="$HOME/sgp-pc01"
install -d -m 755 "$root" "$root/releases"
test ! -e "$root/releases/$1"
test ! -e "$root/releases/.$1.upload"
mkdir "$root/releases/.$1.upload"
REMOTE
tar -C "$directory" -czf - . | remote "tar -xzf - -C \"\$HOME/sgp-pc01/releases/.$release.upload\""
remote "bash -s -- $release" <<'REMOTE'
set -euo pipefail
root="$HOME/sgp-pc01"
cd "$root/releases/.$1.upload"
sha256sum --quiet -c SHA256SUMS
chmod 600 backend.jar
mv "$root/releases/.$1.upload" "$root/releases/$1"
printf 'Versión transferida y SHA-256 verificado: %s\n' "$1"
REMOTE
