#!/usr/bin/env bash
# Ejecutar por SSH tras confirmar con el administrador el puerto y host MySQL.
set -euo pipefail
[[ $(id -un) == _2627_PC01 ]] || exit 1
port=${1:?Indique el puerto autorizado por el administrador}
db_host=${2:-localhost}
[[ "$port" =~ ^[0-9]+$ && "$db_host" =~ ^[a-zA-Z0-9.-]+$ ]] || exit 2
(( port > 1023 && port < 65536 )) || exit 2
config="$HOME/.config/sgp-pc01"
install -d -m 700 "$config" "$HOME/.config/systemd/user"
printf 'SGP_BACKEND_PORT=%s\nSGP_DB_HOST=%s\n' "$port" "$db_host" > "$config/runtime.env"
chmod 600 "$config/runtime.env"
install -m 600 "$(dirname "$0")/sgp-pc01.service" "$HOME/.config/systemd/user/sgp-pc01.service"
systemctl --user daemon-reload
systemctl --user enable sgp-pc01.service
printf '%s\n' 'Servicio instalado y habilitado; se iniciará mediante activate.sh tras comprobar MySQL.'
