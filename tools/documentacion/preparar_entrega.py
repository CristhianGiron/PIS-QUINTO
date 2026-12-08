#!/usr/bin/env python3
# @institucion   Universidad Nacional de Loja
# @carrera       Pedagogía de las Ciencias Experimentales - Informática
# @asignatura    Programación Web
# @docente       Johnny H. Sánchez L.
# @proyecto      Sistema de Gestión de Prácticas (SGP)
# @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
# @file          preparar_entrega.py
# @fecha         2026-11-11 11:02:14
# @nota          Automatiza las tareas de preparar_entrega del proyecto.

"""Package the built SGP candidate without credentials or database backups."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import zipfile

PROJECT = Path(__file__).resolve().parents[2]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--jar', required=True, type=Path)
    parser.add_argument('--frontend-build', required=True, type=Path)
    parser.add_argument('--output-dir', required=True, type=Path)
    args = parser.parse_args()
    version = (PROJECT / 'VERSION').read_text().strip()
    if not re.fullmatch(r'\d+\.\d+\.\d+(?:-[A-Za-z0-9.]+)?', version):
        raise SystemExit('Versión no válida')
    package = args.output_dir.resolve()
    if package == PROJECT or PROJECT in package.parents or package.exists():
        raise SystemExit('Use una carpeta nueva fuera del repositorio')
    if not args.jar.is_file() or not (args.frontend_build / 'index.html').is_file():
        raise SystemExit('Se necesitan un JAR y un frontend ya compilados')
    with zipfile.ZipFile(args.jar) as jar:
        if f'Implementation-Version: {version}' not in jar.read('META-INF/MANIFEST.MF').decode():
            raise SystemExit('La versión del JAR no corresponde a VERSION')
    package.mkdir(parents=True)
    (package / 'backend').mkdir()
    shutil.copy2(args.jar, package / 'backend' / args.jar.name)
    shutil.copytree(args.frontend_build, package / 'frontend')
    shutil.copy2(PROJECT / 'VERSION', package / 'VERSION')
    shutil.copy2(PROJECT / 'PC01_BackEnd/.env.prod.example', package / '.env.prod.example')
    for name in ['iniciar_produccion.sh', 'respaldar_base.py', 'verificar_respaldo.py']:
        (package / 'herramientas').mkdir(exist_ok=True)
        shutil.copy2(PROJECT / 'tools/documentacion' / name, package / 'herramientas' / name)
    (package / 'README.txt').write_text(
        f'SGP {version} — candidata para aceptación institucional\n\n'
        'backend/: JAR ejecutable. frontend/: contenido para el servidor web.\n'
        '.env.prod.example: plantilla sin credenciales; completar en una ubicación privada.\n'
        'herramientas/: iniciador productivo y comprobaciones de respaldo/restauración.\n'
        'No se incluye ninguna base de datos ni archivo de credenciales.\n\n'
        'Requisitos: Java 17 o superior compatible con el JAR, MySQL configurado,\n'
        'y un servidor web para el frontend. El iniciador usa loopback de forma predeterminada.\n'
        'Completar conexión, secreto JWT persistente y ruta SGP_JAR antes de iniciarlo.\n'
        'Flyway aplica migraciones al arrancar: respaldar, restaurar y ensayar antes de\n'
        'actualizar otra instalación. La base local de desarrollo ya se verificó en V27.\n\n'
        'Guía completa en el repositorio: ../PLE-academico/docs/operacion/despliegue-y-recuperacion.md\n'
        'Aceptación pendiente: ../PLE-academico/docs/calidad/aceptacion-version1.md\n'
        'HTTPS, CORS, dominio, proxy de API/WebSocket y servicio deben configurarse en destino.\n'
        'Las pruebas técnicas no sustituyen la aceptación institucional.\n')
    files = sorted(p for p in package.rglob('*') if p.is_file())
    manifest = {'version': version, 'status': 'release-candidate',
                'sourceCommit': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=PROJECT, text=True).strip(),
                'includesUncommittedPreparation': bool(subprocess.check_output(['git', 'status', '--porcelain'], cwd=PROJECT)),
                'files': {str(p.relative_to(package)): hashlib.sha256(p.read_bytes()).hexdigest() for p in files}}
    (package / 'manifest.json').write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n')
    archive = Path(shutil.make_archive(str(package), 'zip', root_dir=package.parent, base_dir=package.name))
    sha = hashlib.sha256(archive.read_bytes()).hexdigest()
    archive.with_suffix('.zip.sha256').write_text(sha + '  ' + archive.name + '\n')
    print(json.dumps({'version': version, 'archive': str(archive), 'sha256': sha, 'files': len(files)}, ensure_ascii=False))


if __name__ == '__main__':
    main()
