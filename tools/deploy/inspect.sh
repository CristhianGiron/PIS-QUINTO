#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "$0")/common.sh"
remote 'bash -s' <<'REMOTE'
set -u
printf '\nIdentidad y directorio\n'
id
pwd
printf '\nJava\n'
command -v java
java -version 2>&1
printf '\nHerramientas disponibles\n'
for tool in systemctl systemd-creds systemd-run loginctl nginx mysql mysqldump curl python3 unzip ss; do
  command -v "$tool" || true
done
printf '\nGestor de servicios de esta cuenta\n'
systemctl --version | head -1
systemctl --user is-system-running || true
systemctl --user list-unit-files --type=service --no-pager || true
loginctl show-user "$(id -un)" -p Linger -p RuntimePath || true
printf '\nDirectorios de la cuenta (solo nombres, sin contenido privado)\n'
find "$HOME" -maxdepth 1 -mindepth 1 -printf '%f\n'
printf '\nPermisos de posibles destinos propios\n'
for path in "$HOME" "$HOME/public_html" "$HOME/www" "$HOME/.config/systemd/user"; do
  if [ -e "$path" ]; then stat -c '%A %U %G %n' "$path"; fi
done
printf '\nPuertos de escucha visibles; un puerto libre NO implica autorización\n'
ss -ltn || true
printf '\nDatos necesarios del administrador\n'
printf '%s\n' 'Confirmar el puerto asignado y el destino o include Nginx delegado para /_2627_PC01.'
REMOTE
