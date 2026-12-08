#!/usr/bin/env bash
# Se ejecuta exclusivamente en la cuenta remota. Nunca restaura la base de datos.
set -euo pipefail
release=${1:?Indique la versión}
[[ "$release" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || exit 2
root="$HOME/sgp-pc01"
config="$HOME/.config/sgp-pc01"
exec 9> "$root/.activate.lock"
flock -n 9 || { echo 'Hay otra activación en curso.' >&2; exit 1; }
cd "$root/releases/$release"
sha256sum --quiet -c SHA256SUMS
[[ $(id -un) == _2627_PC01 ]] || exit 1
[[ -f "$config/runtime.env" ]] || { echo 'Falta configurar el puerto autorizado.' >&2; exit 1; }
# Este archivo solo contiene el puerto, nunca código de shell ni credenciales.
port=$(sed -n 's/^SGP_BACKEND_PORT=\([0-9]*\)$/\1/p' "$config/runtime.env")
[[ "$port" =~ ^[0-9]+$ ]] && (( port > 1023 && port < 65536 )) || exit 1
unit="sgp-pc01-dbcheck-$(date +%s)-$$"
systemd-run --user --wait --pipe --collect --unit="$unit" \
  --property="EnvironmentFile=$config/runtime.env" \
  --property="LoadCredentialEncrypted=db-password:$config/db-password.cred" \
  java -cp "$PWD/ops/mysql-connector.jar:$PWD/ops" DbCheck
old=$(readlink "$root/current" || true)
[[ ! -e "$root/.current-next" && ! -L "$root/.current-next" ]] || exit 1
ln -s "releases/$release" "$root/.current-next"
mv -Tf "$root/.current-next" "$root/current"
restore() {
  if [[ -n "$old" ]]; then
    ln -s "$old" "$root/.current-restore"
    mv -Tf "$root/.current-restore" "$root/current"
    systemctl --user restart sgp-pc01.service
    echo 'Binario anterior restablecido; comprobar su salud. El esquema no se revierte.' >&2
  else
    systemctl --user stop sgp-pc01.service
    echo 'Primer arranque fallido; servicio detenido y versión conservada para diagnóstico.' >&2
  fi
}
if ! systemctl --user restart sgp-pc01.service; then restore; exit 1; fi
ready=false
for ((attempt=0; attempt<60; attempt++)); do
  if systemctl --user is-active --quiet sgp-pc01.service && \
      python3 ops/verify.py "http://127.0.0.1:$port" --api-only >/dev/null 2>&1; then
    ready=true
    break
  fi
  sleep 2
done
if [[ "$ready" != true ]]; then restore; exit 1; fi
if ! python3 ops/verify.py https://www.loxasmart.com/_2627_PC01 --frontend-dir frontend; then
  restore
  exit 1
fi
if [[ -n "$old" && "$old" != "releases/$release" ]]; then
  printf '%s\n' "$old" > "$root/previous"
fi
printf 'Versión activa y verificada por HTTPS: %s\n' "$release"
