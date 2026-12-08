#!/usr/bin/env bash
set -euo pipefail

: "${SGP_JAR:?Indique la ruta del JAR entregado en SGP_JAR}"
: "${SPRING_DATASOURCE_URL:?Configure la URL de base de datos}"
: "${SPRING_DATASOURCE_USERNAME:?Configure el usuario de base de datos}"
: "${SPRING_DATASOURCE_PASSWORD:?Configure la contraseña de base de datos}"
: "${JWT_SECRET:?Configure un secreto JWT persistente y privado}"
if [[ ${#JWT_SECRET} -lt 32 || "$JWT_SECRET" == dev-default-* ]]; then
  printf '%s\n' 'JWT_SECRET debe tener al menos 32 caracteres y no ser el valor de desarrollo.' >&2
  exit 1
fi
if [[ ! -f "$SGP_JAR" ]]; then
  printf '%s\n' 'No se encontró el JAR indicado.' >&2
  exit 1
fi
export SPRING_PROFILES_ACTIVE=prod
export APP_ADMIN_RECOVERY_ENABLED=false
export APP_ADMIN_RECOVERY_SECRET=
export SPRING_JPA_HIBERNATE_DDL_AUTO=validate
export SPRING_FLYWAY_ENABLED=true
export SPRING_FLYWAY_BASELINE_ON_MIGRATE=false
export SPRING_SQL_INIT_MODE=never
export SERVER_ADDRESS="${SERVER_ADDRESS:-127.0.0.1}"
export SERVER_PORT="${SERVER_PORT:-8080}"
exec java -jar "$SGP_JAR"
