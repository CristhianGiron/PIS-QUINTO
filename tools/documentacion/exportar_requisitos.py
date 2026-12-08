#!/usr/bin/env python3
# @institucion   Universidad Nacional de Loja
# @carrera       Pedagogía de las Ciencias Experimentales - Informática
# @asignatura    Programación Web
# @docente       Johnny H. Sánchez L.
# @proyecto      Sistema de Gestión de Prácticas (SGP)
# @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
# @file          exportar_requisitos.py
# @fecha         2026-11-11 11:45:51
# @nota          Automatiza las tareas de exportar_requisitos del proyecto.

"""Generate tabular requirements and the use-case diagram from the Markdown source."""
from pathlib import Path
import argparse
import csv
import io
import re

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / 'PLE-academico/docs/requisitos/especificacion.md'
TABLES = {'Requisitos': 'requisitos', 'Actores': 'actores', 'Casos de uso': 'casos-de-uso',
          'REQ_ACT': 'requisitos-actores', 'CU_ACT': 'casos-actores', 'REQ_CU': 'requisitos-casos'}


def read_tables():
    result, heading = {}, None
    for line in SOURCE.read_text().splitlines():
        if line.startswith('## '):
            heading = line[3:].strip()
        elif heading in TABLES and line.startswith('|'):
            cells = [c.strip() for c in line.strip('|').split('|')]
            if all(re.fullmatch(r':?-+:?', c) for c in cells):
                continue
            if cells[0].startswith('**Separador'):
                continue
            result.setdefault(heading, []).append(cells)
    for name in TABLES:
        rows = result[name]
        assert all(len(row) == len(rows[0]) for row in rows), 'Ancho de tabla inconsistente: ' + name
        ids = [row[0] for row in rows[1:]]
        assert len(ids) == len(set(ids)), 'Identificadores repetidos: ' + name
    requirements = {row[0] for row in result['Requisitos'][1:]}
    actors = {row[0] for row in result['Actores'][1:]}
    cases = {row[0] for row in result['Casos de uso'][1:]}
    for name, row_ids, column_ids in [('REQ_ACT', requirements, actors), ('CU_ACT', cases, actors), ('REQ_CU', requirements, cases)]:
        rows = result[name]
        assert {r[0] for r in rows[1:]} == row_ids, 'Trazabilidad incompleta: ' + name
        assert set(rows[0][1:]) == column_ids, 'Columnas sin correspondencia: ' + name
        assert all(cell in {'', '☑'} for r in rows[1:] for cell in r[1:]), 'Marca de relación inválida'
    return result


def artifacts():
    tables = read_tables()
    result = {}
    for name, filename in TABLES.items():
        output = io.StringIO(newline='')
        writer = csv.writer(output, lineterminator='\n')
        writer.writerows(tables[name])
        result[ROOT / 'PLE-academico/docs/requisitos/catalogos' / (filename + '.csv')] = output.getvalue()
    lines = ['@startuml', 'title SGP — Casos de uso y actores', 'left to right direction',
             'skinparam shadowing false', 'skinparam packageStyle rectangle']
    for code, name, _ in tables['Actores'][1:]:
        if code != 'ACT-008':
            lines.append('actor "' + name + '" as ' + code.replace('-', ''))
    lines.append('rectangle "Sistema de Gestión de Prácticas" {')
    for code, name, _ in tables['Casos de uso'][1:]:
        lines.append('  usecase "' + code + '\\n' + name + '" as ' + code.replace('-', ''))
    lines.append('}')
    header = tables['CU_ACT'][0]
    for row in tables['CU_ACT'][1:]:
        for actor, mark in zip(header[1:], row[1:]):
            if mark and actor != 'ACT-008':
                lines.append(actor.replace('-', '') + ' --> ' + row[0].replace('-', ''))
    lines += ['legend bottom', '  Fuente: PLE-academico/docs/requisitos/especificacion.md',
              '  Las asociaciones representan participación; los permisos se precisan en las guías de producto.', 'endlegend', '@enduml', '']
    result[ROOT / 'PLE-academico/docs/requisitos/artefactos/diagrama-casos-de-uso.puml'] = '\n'.join(lines)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--aplicar', action='store_true')
    args = parser.parse_args()
    errors = []
    for path, expected in artifacts().items():
        current = path.read_text() if path.exists() else ''
        # The academic header is managed separately; it is not source data.
        current = re.sub(r"(?s)/'\s*\n\s*@institucion\b.*?'/\s*\n", '', current)
        if current != expected:
            if args.aplicar:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(expected)
            else:
                errors.append(str(path.relative_to(ROOT)))
    if errors:
        raise SystemExit('Representaciones desactualizadas: ' + ', '.join(errors))
    print('Catálogos y diagrama sincronizados con la especificación.')


if __name__ == '__main__':
    main()
