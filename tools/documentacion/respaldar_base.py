#!/usr/bin/env python3
# @institucion   Universidad Nacional de Loja
# @carrera       Pedagogía de las Ciencias Experimentales - Informática
# @asignatura    Programación Web
# @docente       Johnny H. Sánchez L.
# @proyecto      Sistema de Gestión de Prácticas (SGP)
# @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
# @file          respaldar_base.py
# @fecha         2026-11-11 11:02:14
# @nota          Automatiza las tareas de respaldar_base del proyecto.

"""Create a private logical MySQL backup and verifiable table fingerprints."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
from datetime import datetime
from zoneinfo import ZoneInfo

PROJECT = Path(__file__).resolve().parents[2]


def identifier(value):
    if not re.fullmatch(r'[A-Za-z0-9_]+', value):
        raise ValueError('Identificador SQL no admitido')
    return '`' + value + '`'


def query(defaults, database, sql):
    result = subprocess.run(
        ['mysql', '--defaults-file=' + str(defaults), '--batch', '--raw',
         '--skip-column-names', '--default-character-set=utf8mb4', database,
         '-e', sql], capture_output=True, check=True, text=True)
    return [line.split('\t') for line in result.stdout.splitlines()]


def snapshot(defaults, database, columns_by_table=None):
    """Fingerprint values, including binary PDFs, without returning their contents."""
    identifier(database)
    if columns_by_table is None:
        tables = query(defaults, database,
                       'SELECT TABLE_NAME,ENGINE FROM information_schema.TABLES '
                       'WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE="BASE TABLE" ORDER BY TABLE_NAME')
        if any(engine != 'InnoDB' for _, engine in tables):
            raise ValueError('La copia consistente exige que las tablas sean InnoDB')
        columns_by_table = {
            table: [row[0] for row in query(defaults, database,
                'SHOW COLUMNS FROM ' + identifier(table))]
            for table, _ in tables
        }
    result = {}
    for table, columns in columns_by_table.items():
        expressions = ["IF(" + identifier(c) + " IS NULL,'N',CONCAT('V',HEX(CAST(" + identifier(c) + ' AS BINARY))))'
                       for c in columns]
        sql = "SELECT SHA2(CONCAT_WS(':'," + ','.join(expressions) + '),256) FROM ' + identifier(table)
        rows = sorted(row[0] for row in query(defaults, database, sql))
        result[table] = {'columns': columns, 'rows': len(rows),
                         'sha256': hashlib.sha256(('\n'.join(rows) + '\n').encode()).hexdigest()}
    return result


def backup(defaults, database, output):
    defaults = Path(defaults).resolve()
    output = Path(output).resolve()
    if not defaults.is_file() or defaults.stat().st_mode & 0o077:
        raise ValueError('El archivo de conexión debe ser privado, con permisos 0600')
    if output == PROJECT or PROJECT in output.parents:
        raise ValueError('El respaldo debe quedar fuera del repositorio')
    identifier(database)
    # No writer may change the dataset between the fingerprint checks and the dump.
    before = snapshot(defaults, database)
    output.mkdir(parents=True, mode=0o700, exist_ok=False)
    output.chmod(0o700)
    partial = output / 'database.sql.partial'
    fd = os.open(partial, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    with os.fdopen(fd, 'wb') as stream:
        subprocess.run(['mysqldump', '--defaults-file=' + str(defaults),
                        '--no-tablespaces', '--set-gtid-purged=OFF', '--single-transaction', '--quick', '--hex-blob', '--routines',
                        '--events', '--triggers', '--skip-lock-tables',
                        '--default-character-set=utf8mb4', database],
                       stdout=stream, stderr=subprocess.PIPE, check=True)
    after = snapshot(defaults, database)
    if before != after:
        raise RuntimeError('La base cambió durante la copia; repetir en una ventana sin escrituras')
    target = output / 'database.sql'
    partial.rename(target)
    document = {'createdAt': datetime.now(ZoneInfo('America/Guayaquil')).isoformat(),
                'database': database, 'dumpFile': target.name, 'bytes': target.stat().st_size,
                'sha256': hashlib.sha256(target.read_bytes()).hexdigest(), 'tables': after,
                'restoreVerified': False}
    manifest = output / 'manifest.json'
    fd = os.open(manifest, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    with os.fdopen(fd, 'w') as stream:
        json.dump(document, stream, indent=2, ensure_ascii=False)
        stream.write('\n')
    return document


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--defaults-file', required=True, type=Path,
                        help='Archivo privado de conexión MySQL; nunca se copia al respaldo')
    parser.add_argument('--database', required=True)
    parser.add_argument('--output-dir', required=True, type=Path)
    args = parser.parse_args()
    try:
        result = backup(args.defaults_file, args.database, args.output_dir)
    except (ValueError, RuntimeError, OSError, subprocess.CalledProcessError) as error:
        # Avoid logging client commands, credentials or contents of the dump.
        raise SystemExit('No se completó el respaldo: ' + type(error).__name__)
    print(json.dumps({'output': str(args.output_dir.resolve()), 'tables': len(result['tables']),
                      'bytes': result['bytes'], 'sha256': result['sha256'],
                      'restoreVerified': False}, ensure_ascii=False))


if __name__ == '__main__':
    main()
