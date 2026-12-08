#!/usr/bin/env python3
# @institucion   Universidad Nacional de Loja
# @carrera       Pedagogía de las Ciencias Experimentales - Informática
# @asignatura    Programación Web
# @docente       Johnny H. Sánchez L.
# @proyecto      Sistema de Gestión de Prácticas (SGP)
# @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
# @file          catalogar_documentos.py
# @fecha         2026-11-11 11:45:51
# @nota          Automatiza las tareas de catalogar_documentos del proyecto.

"""Maintain the control block and catalogue of active SGP documents."""
from pathlib import Path
import argparse
import hashlib
import json
import re
from datetime import datetime
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[3]
CATALOGUE = ROOT / 'PLE-academico/docs/gestion/catalogo-documentos.json'
CONTROL = re.compile(r'(?m)^> \*\*Control documental:\*\*[^\n]*\n(?:\n)?')


def description(path):
    area = path.relative_to(ROOT / 'PLE-academico/docs').parts[0]
    if area == 'academico':
        return 'Documento académico', 'Referencia', 'Comunidad académica'
    if path.name == 'aceptacion-version1.md':
        return 'Acta de aceptación', 'Plantilla pendiente', 'Responsables institucionales'
    if area == 'calidad' and 'datos' in path.parts:
        return 'Datos de demostración', 'Referencia', 'Desarrollo y QA'
    if path.name == 'README.md':
        return 'Índice', 'Vigente', 'Lectores de la sección'
    return {
        'api': ('Referencia API', 'Vigente', 'Desarrollo y QA'),
        'producto': ('Guía funcional', 'Vigente', 'Usuarios y responsables'),
        'requisitos': ('Especificación', 'Vigente', 'Equipo del proyecto'),
        'desarrollo': ('Guía técnica', 'Vigente', 'Desarrollo'),
        'operacion': ('Procedimiento', 'Vigente', 'Operación'),
        'gestion': ('Control documental', 'Vigente', 'Mantenedores'),
        'calidad': ('Plan de verificación', 'Vigente', 'QA y responsables'),
    }.get(area, ('Índice', 'Vigente', 'Lectores del proyecto'))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--aplicar', action='store_true')
    args = parser.parse_args()
    version = (ROOT / 'PIS-QUINTO/VERSION').read_text().strip()
    today = datetime.now(ZoneInfo('America/Guayaquil')).date().isoformat()
    old = json.loads(CATALOGUE.read_text()) if CATALOGUE.exists() else {'documentos': []}
    previous = {row['ruta']: row for row in old['documentos']}
    documents, errors = [], []
    for path in sorted((ROOT / 'PLE-academico/docs').rglob('*.md')):
        relative = path.relative_to(ROOT).as_posix()
        if any(p in path.parts for p in ['archivo', 'ejecuciones', 'node_modules', '__pycache__']):
            continue
        original = path.read_text()
        content = re.sub(r'^<!--\s*\n\s*@institucion\b[\s\S]*?-->\s*\n', '', original)
        content = CONTROL.sub('', content)
        match = re.search(r'^# (.+)$', content, re.M)
        if not match:
            errors.append('Falta el título: ' + relative)
            continue
        digest = hashlib.sha256(content.encode()).hexdigest()
        old_entry = previous.get(relative, {})
        revised = old_entry.get('revisionDocumental', today) if old_entry.get('contenidoSha256') == digest else today
        kind, state, audience = description(path)
        identity = 'DOC-' + hashlib.sha256(relative.encode()).hexdigest()[:8].upper()
        block = (f'> **Control documental:** {identity} · {kind} · {state} · '
                 f'Referencia: {version} · Revisión documental: {revised}\n\n')
        without_control = CONTROL.sub('', original)
        heading = re.search(r'^# .+\n', without_control, re.M)
        desired = without_control[:heading.end()] + '\n' + block + without_control[heading.end():].lstrip('\n')
        if original != desired:
            if args.aplicar:
                path.write_text(desired)
            else:
                errors.append('Control desactualizado: ' + relative)
        documents.append({'id': identity, 'ruta': relative, 'titulo': match[1], 'tipo': kind,
                          'estado': state, 'audiencia': audience, 'versionReferencia': version,
                          'revisionDocumental': revised, 'contenidoSha256': digest})
    result = {'versionReferencia': version,
              'alcance': 'Documentos activos y de referencia; los resultados históricos se consultan en PLE-academico/docs/archivo/.',
              'documentos': documents}
    rendered = json.dumps(result, ensure_ascii=False, indent=2) + '\n'
    if args.aplicar:
        CATALOGUE.write_text(rendered)
    elif not CATALOGUE.exists() or CATALOGUE.read_text() != rendered:
        errors.append('Catálogo documental desactualizado')
    print(json.dumps({'documentosControlados': len(documents), 'errores': errors}, ensure_ascii=False))
    raise SystemExit(1 if errors else 0)


if __name__ == '__main__':
    main()
