#!/usr/bin/env python3
# @institucion   Universidad Nacional de Loja
# @carrera       Pedagogía de las Ciencias Experimentales - Informática
# @asignatura    Programación Web
# @docente       Johnny H. Sánchez L.
# @proyecto      Sistema de Gestión de Prácticas (SGP)
# @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
# @file          verificar_respaldo.py
# @fecha         2026-11-11 11:02:14
# @nota          Automatiza las tareas de verificar_respaldo del proyecto.

"""Verify a restored MySQL against the private manifest, including BLOB data."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
from respaldar_base import snapshot


def verify(defaults, database, manifest_path):
    if defaults.stat().st_mode & 0o077:
        raise ValueError('El archivo de conexión debe ser privado')
    document = json.loads(manifest_path.read_text())
    filename = document['dumpFile']
    if Path(filename).name != filename:
        raise ValueError('Nombre de volcado no admitido')
    dump = manifest_path.parent / filename
    if hashlib.sha256(dump.read_bytes()).hexdigest() != document['sha256']:
        raise ValueError('La huella del archivo SQL no coincide')
    columns = {table: meta['columns'] for table, meta in document['tables'].items()}
    actual = snapshot(defaults.resolve(), database, columns)
    mismatches = [name for name in columns if actual[name] != document['tables'][name]]
    if mismatches:
        raise ValueError('La restauración no coincide en: ' + ', '.join(mismatches))
    return {'dumpSha256': document['sha256'], 'tablesVerified': len(columns),
            'rowsVerified': sum(row['rows'] for row in actual.values()),
            'restoredContentsMatch': True}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--defaults-file', required=True, type=Path)
    parser.add_argument('--database', required=True)
    parser.add_argument('--manifest', required=True, type=Path)
    args = parser.parse_args()
    try:
        result = verify(args.defaults_file, args.database, args.manifest)
    except (ValueError, KeyError, OSError, subprocess.CalledProcessError) as error:
        raise SystemExit('No se verificó el respaldo: ' + type(error).__name__)
    print(json.dumps(result, ensure_ascii=False))


if __name__ == '__main__':
    main()
