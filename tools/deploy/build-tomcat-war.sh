#!/usr/bin/env bash
set -euo pipefail

TOOLS_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
PROJECT_ROOT=$(cd -- "$TOOLS_DIR/../.." && pwd)
BACKEND="$PROJECT_ROOT/PC01_BackEnd"
STAGING=$(mktemp -d "${TMPDIR:-/tmp}/sgp-tomcat-war.XXXXXX")
trap 'rm -rf "$STAGING"' EXIT

mkdir -p "$STAGING/PC01_BackEnd"
tar -C "$BACKEND" --exclude=./target --exclude=./.git -cf - . \
  | tar -C "$STAGING/PC01_BackEnd" -xf -

python3 - "$STAGING/PC01_BackEnd" <<'PY'
from pathlib import Path
import sys

root = Path(sys.argv[1])
pom_path = root / "pom.xml"
pom = pom_path.read_text(encoding="utf-8")

parent_version = "<version>4.0.6</version>"
if pom.count(parent_version) != 1:
    raise SystemExit("No se encontró una única versión Spring Boot 4.0.6 para aislar")
pom = pom.replace(parent_version, "<version>3.5.16</version>", 1)

flyway_starter = (
    "<groupId>org.springframework.boot</groupId>\n"
    "\t\t\t<artifactId>spring-boot-starter-flyway</artifactId>"
)
flyway_core = (
    "<groupId>org.flywaydb</groupId>\n"
    "\t\t\t<artifactId>flyway-core</artifactId>"
)
if pom.count(flyway_starter) != 1:
    raise SystemExit("No se encontró el starter Flyway de Spring Boot 4")
pom = pom.replace(flyway_starter, flyway_core, 1)

tomcat_dependencies = """
		<dependency>
			<groupId>com.kohlschutter.junixsocket</groupId>
			<artifactId>junixsocket-mysql</artifactId>
			<version>2.11.1</version>
		</dependency>
		<dependency>
			<groupId>com.kohlschutter.junixsocket</groupId>
			<artifactId>junixsocket-native-common</artifactId>
			<version>2.11.1</version>
		</dependency>
"""
if "junixsocket-mysql" not in pom:
    pom = pom.replace("\t</dependencies>", tomcat_dependencies + "\t</dependencies>", 1)
pom_path.write_text(pom, encoding="utf-8")

sanitizer = root / "src/main/java/com/sgp/systemsgp/config/DebugPropertySanitizer.java"
source = sanitizer.read_text(encoding="utf-8")
boot4_api = "org.springframework.boot.EnvironmentPostProcessor"
if source.count(boot4_api) != 1:
    raise SystemExit("No se encontró la API Boot 4 de EnvironmentPostProcessor")
sanitizer.write_text(source.replace(boot4_api, "org.springframework.boot.env.EnvironmentPostProcessor"), encoding="utf-8")

factories = root / "src/main/resources/META-INF/spring.factories"
registry = factories.read_text(encoding="utf-8")
if registry.count("org.springframework.boot.EnvironmentPostProcessor") != 1:
    raise SystemExit("No se encontró el registro Boot 4 de EnvironmentPostProcessor")
factories.write_text(
    registry.replace(
        "org.springframework.boot.EnvironmentPostProcessor",
        "org.springframework.boot.env.EnvironmentPostProcessor",
    ),
    encoding="utf-8",
)
PY

maven_repo_args=()
if [[ -n "${MAVEN_REPO_LOCAL:-}" ]]; then
  maven_repo_args+=("-Dmaven.repo.local=$MAVEN_REPO_LOCAL")
fi
(
  cd "$STAGING/PC01_BackEnd"
  ./mvnw -B "${maven_repo_args[@]}" -DskipTests clean package
)

mkdir -p "$BACKEND/target"
python3 "$TOOLS_DIR/prepare-tomcat-war.py" \
  "$STAGING/PC01_BackEnd/target/PC01_BackEnd-1.0.0-rc.1.war" \
  "$BACKEND/target/PC01_BackEnd-Tomcat10.war"

boot_version=$(unzip -p "$BACKEND/target/PC01_BackEnd-Tomcat10.war" META-INF/MANIFEST.MF \
  | sed -n 's/^Spring-Boot-Version: //p' | tr -d '\r')
[[ "$boot_version" == "3.5.16" ]] || {
  echo "El WAR Tomcat no quedó con Spring Boot 3.5.16 (detectado: $boot_version)" >&2
  exit 1
}
unzip -Z1 "$BACKEND/target/PC01_BackEnd-Tomcat10.war" \
  | grep -q '^WEB-INF/lib/junixsocket-mysql-2.11.1.jar$'
unzip -Z1 "$BACKEND/target/PC01_BackEnd-Tomcat10.war" \
  | grep -q '^WEB-INF/lib/junixsocket-native-common-2.11.1.jar$'

sha256sum "$BACKEND/target/PC01_BackEnd-Tomcat10.war"
echo "WAR Tomcat aislado listo; el pom.xml local conserva Spring Boot 4.0.6."
