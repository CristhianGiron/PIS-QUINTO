#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "$0")/common.sh"
release=${1:-$(date -u +%Y%m%dT%H%M%SZ)}
[[ "$release" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || exit 2
destination="$PROJECT_ROOT/.deploy/$release"
[[ ! -e "$destination" ]] || { echo 'La versión ya existe.' >&2; exit 1; }
(
  cd "$PROJECT_ROOT/PC01_BackEnd"
  args=()
  if [[ -n ${TEST_JAVA:-} ]]; then args+=("-Djvm=$TEST_JAVA"); fi
  # Evita el auto-attach de Mockito en JVM o entornos que lo restringen.
  if [[ -n ${MOCKITO_AGENT:-} ]]; then args+=("-DargLine=-javaagent:$MOCKITO_AGENT"); fi
  ./mvnw -B clean verify "${args[@]}"
)
npm ci --prefix "$PROJECT_ROOT/PC01_FrontEnd" --no-audit --no-fund
CI=true npm test --prefix "$PROJECT_ROOT/PC01_FrontEnd" -- --watchAll=false --runInBand
PUBLIC_URL=/_2627_PC01 REACT_APP_API_BASE_URL=/_2627_PC01 GENERATE_SOURCEMAP=false \
  npm run build --prefix "$PROJECT_ROOT/PC01_FrontEnd"
mkdir -p "$destination/frontend" "$destination/ops"
cp "$PROJECT_ROOT/PC01_BackEnd/target/PC01_BackEnd-1.0.0-rc.1.jar" "$destination/backend.jar"
cp -a "$PROJECT_ROOT/PC01_FrontEnd/build/." "$destination/frontend/"
cp "$DEPLOY_TOOLS"/{run-backend.sh,DbCheck.java,verify.py,activate.sh,install-service.sh,sgp-pc01.service,provision-secrets.py,nginx-location.conf.template} "$destination/ops/"
"${JAVA_HOME:+$JAVA_HOME/bin/}javac" --release 17 -d "$destination/ops" "$DEPLOY_TOOLS/DbCheck.java"
# Solo el conector JDBC, sin dependencias ni configuración privada del desarrollador.
python3 - "$destination" <<'PY'
from pathlib import Path
import sys, zipfile
out = Path(sys.argv[1])
with zipfile.ZipFile(out / 'backend.jar') as jar:
    driver, = [n for n in jar.namelist() if n.startswith('BOOT-INF/lib/mysql-connector-j-') and n.endswith('.jar')]
    (out / 'ops/mysql-connector.jar').write_bytes(jar.read(driver))
PY
(
  cd "$destination"
  find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS
)
printf 'Versión preparada: %s\n' "$destination"
