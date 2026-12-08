#!/usr/bin/env bash
# Ubuntu/Debian: ejecutar con sudo bash tools/configurar-java25-global.sh
set -euo pipefail
if [[ $EUID -ne 0 ]]; then
  echo 'Se necesitan permisos de administrador: sudo bash tools/configurar-java25-global.sh' >&2
  exit 1
fi

backup=$(mktemp -d /var/backups/java25-global-XXXXXXXX)
chmod 700 "$backup"
for file in /etc/environment /etc/profile.d/zz-java25.sh; do
  if [[ -f "$file" ]]; then cp -p "$file" "$backup/$(basename "$file")"; fi
done
update-alternatives --query java > "$backup/alternativa-java.txt"
update-alternatives --query javac > "$backup/alternativa-javac.txt"

apt-get install -y openjdk-25-jdk-headless
jdk=/usr/lib/jvm/java-25-openjdk-amd64
[[ -x "$jdk/bin/java" && -x "$jdk/bin/javac" ]] || exit 1
"$jdk/bin/java" -version
"$jdk/bin/javac" -version

update-alternatives --set java "$jdk/bin/java"
update-alternatives --set javac "$jdk/bin/javac"

python3 - <<'PY'
from pathlib import Path
import re
p = Path('/etc/environment')
s = p.read_text() if p.exists() else ''
value = 'JAVA_HOME=/usr/lib/jvm/java-25-openjdk-amd64'
if re.search(r'^JAVA_HOME=', s, re.M):
    s = re.sub(r'^JAVA_HOME=.*$', value, s, flags=re.M)
else:
    s = s.rstrip('\n') + '\n' + value + '\n'
p.write_text(s)
p.chmod(0o644)
PY
cat > /etc/profile.d/zz-java25.sh <<'EOF'
# Java 25 para las nuevas sesiones del sistema.
export JAVA_HOME=/usr/lib/jvm/java-25-openjdk-amd64
export PATH="$JAVA_HOME/bin:$PATH"
EOF
chmod 644 /etc/profile.d/zz-java25.sh

export JAVA_HOME="$jdk"
export PATH="$JAVA_HOME/bin:$PATH"
java -version
javac -version
printf 'Java 25 configurado para el sistema. Respaldo: %s\nCierre sesión y vuelva a entrar para actualizar también las aplicaciones gráficas.\n' "$backup"
