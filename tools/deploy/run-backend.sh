#!/usr/bin/env bash
set -euo pipefail
set +x
: "${CREDENTIALS_DIRECTORY:?systemd debe suministrar las credenciales en memoria}"
: "${SGP_BACKEND_PORT:?Falta el puerto autorizado}"
export SPRING_DATASOURCE_PASSWORD
export JWT_SECRET
SPRING_DATASOURCE_PASSWORD=$(< "$CREDENTIALS_DIRECTORY/db-password")
JWT_SECRET=$(< "$CREDENTIALS_DIRECTORY/jwt-secret")
[[ -n "$SPRING_DATASOURCE_PASSWORD" && ${#JWT_SECRET} -ge 32 ]] || exit 1
export SPRING_PROFILES_ACTIVE=loxasmart
exec java -jar "$HOME/sgp-pc01/current/backend.jar"
