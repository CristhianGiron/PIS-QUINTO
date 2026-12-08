#!/usr/bin/env bash
# Cargar con: source tools/java25.sh
# Selecciona un JDK 25 completo sin modificar las alternativas del sistema.
sgp_use_java25() {
  local project_dir candidate detected
  project_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd) || return 1
  local candidates=("${SGP_JAVA25_HOME:-}" "${JAVA_HOME:-}" "$project_dir/../.tools/java-25" /usr/lib/jvm/java-25-openjdk-amd64)
  if [[ -x /usr/libexec/java_home ]]; then
    detected=$(/usr/libexec/java_home -v 25 2>/dev/null) && candidates+=("$detected")
  fi
  for candidate in "${candidates[@]}"; do
    [[ -n "$candidate" && -x "$candidate/bin/java" && -x "$candidate/bin/javac" ]] || continue
    if "$candidate/bin/java" -version 2>&1 | grep -Eq 'version "25([."]|$)' &&
       "$candidate/bin/javac" -version 2>&1 | grep -Eq '^javac 25([.]|$)'; then
      export JAVA_HOME="$candidate"
      export PATH="$JAVA_HOME/bin:$PATH"
      return 0
    fi
  done
  echo 'Se requiere un JDK 25 completo. Instálelo y defina SGP_JAVA25_HOME con su ruta.' >&2
  return 1
}
if sgp_use_java25; then
  unset -f sgp_use_java25
else
  unset -f sgp_use_java25
  return 1 2>/dev/null || exit 1
fi
