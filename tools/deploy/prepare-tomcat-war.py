#!/usr/bin/env python3
"""Prepare the production WAR for Loxasmart's external Tomcat installation."""

from __future__ import annotations

import argparse
import os
import tempfile
import zipfile
from pathlib import Path


RUNTIME_CONFIG = "optional:file:/home/_2627_PC01/.sgp-deploy/runtime-secrets.properties"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    source = args.source.resolve()
    destination = args.destination.resolve()
    if source == destination or not source.is_file():
        parser.error("el origen debe ser un WAR existente y distinto del destino")

    with zipfile.ZipFile(source) as archive:
        properties_path = "WEB-INF/classes/application.properties"
        try:
            properties = archive.read(properties_path).decode("utf-8")
        except KeyError:
            parser.error(f"el WAR no contiene {properties_path}")
        lines = properties.splitlines()
        lines = [
            "spring.profiles.default=loxasmart" if line.startswith("spring.profiles.default=") else line
            for line in lines
        ]
        if not any(line.startswith("spring.profiles.default=") for line in lines):
            lines.insert(0, "spring.profiles.default=loxasmart")
        import_line = f"spring.config.import={RUNTIME_CONFIG}"
        lines = [line for line in lines if not line.startswith("spring.config.import=")]
        lines.insert(1, import_line)
        patched = ("\n".join(lines) + "\n").encode("utf-8")

        destination.parent.mkdir(parents=True, exist_ok=True)
        fd, temporary_name = tempfile.mkstemp(prefix=f".{destination.name}.", dir=destination.parent)
        os.close(fd)
        try:
            with zipfile.ZipFile(temporary_name, "w") as output:
                for info in archive.infolist():
                    data = patched if info.filename == properties_path else archive.read(info.filename)
                    output.writestr(info, data)
            os.replace(temporary_name, destination)
        finally:
            if os.path.exists(temporary_name):
                os.unlink(temporary_name)

    print(f"WAR Tomcat preparado: {destination}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
