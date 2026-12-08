#!/usr/bin/env python3
# @institucion   Universidad Nacional de Loja
# @carrera       Pedagogía de las Ciencias Experimentales - Informática
# @asignatura    Programación Web
# @docente       Johnny H. Sánchez L.
# @proyecto      Sistema de Gestión de Prácticas (SGP)
# @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
# @file          cargar_imagenes_demostracion.py
# @fecha         2026-12-06 23:34:00
# @nota          Automatiza las tareas de cargar_imagenes_demostracion del proyecto.

"""Carga imágenes de prueba por API local sin sustituir imágenes existentes.

Requiere SGP_DEMO_ADMIN_PASSWORD y SGP_DEMO_PASSWORD. El manifiesto JSON
contiene las fuentes y los archivos descargados; --backup señala el respaldo
SQL previo. No crea cuentas ni cambia contraseñas o estados académicos.
"""

import argparse
import io
import json
import mimetypes
import os
from pathlib import Path
import time
from urllib.parse import urlparse

from PIL import Image
import requests


class ImageDemo:
    def __init__(self, args):
        self.base = os.environ.get('SGP_DEMO_URL', 'http://localhost:8080').rstrip('/')
        if urlparse(self.base).hostname not in ('localhost', '127.0.0.1', '::1'):
            raise ValueError('La carga solo admite una API local.')
        if not args.backup.is_file() or args.backup.stat().st_size == 0:
            raise ValueError('Se necesita un respaldo SQL previo y no vacío.')
        self.assets = {a['key']: a for a in json.loads(args.manifest.read_text())}
        for asset in self.assets.values():
            with Image.open(asset['file']) as image:
                image.verify()
        self.s = requests.Session()
        self.s.trust_env = False
        self.events = []
        self.checks = []
        self.sessions = {}
        self.args = args
        self.admin = self.login(os.environ.get('SGP_DEMO_ADMIN_USER', 'admin'),
                                os.environ['SGP_DEMO_ADMIN_PASSWORD'])

    def request(self, method, path, auth=None, **kwargs):
        for attempt in range(30):
            headers = {'Authorization': 'Bearer ' + auth['accessToken']} if auth else {}
            response = self.s.request(method, self.base + path, headers=headers,
                                      timeout=60, **kwargs)
            if response.status_code != 429:
                break
            delay = max(1, int(response.headers.get('Retry-After', '15')))
            print(f'Límite de solicitudes: esperando {delay}s.', flush=True)
            # Pausas cortas permiten interrumpir la carga sin perder lo guardado.
            for _ in range(delay):
                time.sleep(1)
        if not response.ok:
            raise RuntimeError(f'{method} {path}: HTTP {response.status_code}')
        return response

    def login(self, username, password):
        auth = self.request('POST', '/api/auth/login',
                            json={'username': username, 'password': password}).json()
        self.sessions[username] = auth
        return auth

    def rows(self, path, auth):
        rows, page = [], 0
        while True:
            data = self.request('GET', path + ('&' if '?' in path else '?')
                                + f'page={page}&size=100', auth).json()
            if isinstance(data, list):
                return data
            rows.extend(data['content'])
            page += 1
            if page >= data.get('totalPages', 1):
                return rows

    def upload(self, method, path, key, auth, field='image', payload=False, data=None):
        asset = self.assets[key]
        file = Path(asset['file'])
        files = {field: (file.name, file.read_bytes(),
                         mimetypes.guess_type(file.name)[0])}
        if payload:
            files['data'] = ('datos.json', '{}', 'application/json')
        result = self.request(method, path, auth, files=files, data=data).json()
        event = {'path': path, 'asset': key, 'id': result.get('id')}
        self.events.append(event)
        print('Cargada:', path, key, flush=True)
        self.save()
        return result

    def verify(self, path, auth):
        response = self.request('GET', path, auth)
        with Image.open(io.BytesIO(response.content)) as image:
            image.load()
            dimensions = image.size
        self.checks.append({'path': path, 'status': response.status_code,
                            'dimensions': dimensions, 'bytes': len(response.content)})

    def save(self):
        self.args.output.write_text(json.dumps({'uploads': self.events,
            'imageChecks': self.checks}, ensure_ascii=False, indent=2))
        if self.args.session_cache:
            # Credenciales temporales solo para QA de navegador, fuera del repo.
            fd = os.open(self.args.session_cache, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
            with os.fdopen(fd, 'w') as stream:
                json.dump(self.sessions, stream)

    def run(self):
        for course in self.rows('/api/courses', self.admin):
            if not course['code'].startswith('CUR-2026-'):
                continue
            if not course.get('coverImageUrl'):
                self.upload('PUT', f"/api/courses/{course['id']}/cover",
                            'campus' if course['id'] % 2 else 'aula', self.admin)
            self.verify(f"/api/courses/{course['id']}/cover", self.admin)
        for institution in self.rows('/api/institutions', self.admin):
            if institution['code'] not in ('UNL', '11H09926'):
                continue
            if not institution.get('logoImageUrl'):
                self.upload('PATCH', f"/api/institutions/{institution['id']}",
                            'unl' if institution['code'] == 'UNL' else 'aula',
                            self.admin, payload=True)
            self.verify(f"/api/institutions/{institution['id']}/logo", self.admin)
        banners = [
            ('PAGE_HEADER', 'campus', 'Aprender, acompañar y compartir'),
            ('DASHBOARD', 'aula', 'Acompañamiento en el aula'),
            ('DASHBOARD', 'campus', 'Aprendizaje con tecnología'),
            ('DASHBOARD', 'estudiantes', 'Comunidad de aprendizaje'),
        ]
        for order, (placement, asset, title) in enumerate(banners):
            title = 'Demostración — ' + title
            existing = self.rows('/api/admin/interface-images?placement=' + placement,
                                 self.admin)
            banner = next((b for b in existing if b['title'] == title), None)
            if banner is None:
                banner = self.upload('POST', '/api/admin/interface-images', asset,
                    self.admin, field='file', data={'title': title,
                    'description': 'Imagen ilustrativa de prueba. Fuente: PxHere (CC0).',
                    'placement': placement, 'displayOrder': order, 'active': 'true'})
            self.verify(banner['contentUrl'], None)
        practices = self.rows('/api/enrollments/practices', self.admin)
        for account in sorted(self.rows('/api/account', self.admin), key=lambda a: a['id']):
            username = account['username']
            if username != os.environ.get('SGP_DEMO_ADMIN_USER', 'admin') and not username.startswith('demo2026.'):
                continue
            auth = self.admin if username == os.environ.get('SGP_DEMO_ADMIN_USER', 'admin') else self.login(username, os.environ['SGP_DEMO_PASSWORD'])
            if not account.get('profileImageUrl'):
                self.upload('PUT', '/api/account/me', f"perfil-{1 + (account['id'] - 1) % 18:02}",
                            auth, field='file', payload=True)
            self.verify(f"/api/account/{account['id']}/image", auth)
            if 'ROLE_ESTUDIANTE' not in account['roles']:
                continue
            photos = self.rows('/api/practice-photos/me', auth)
            for practice in practices:
                if practice['student'] != username or practice['status'] != 'APPROVED' or practice.get('archived') or not practice.get('courseActive'):
                    continue
                for asset, label in [('aula', 'Aula y aprendizaje'), ('campus', 'Aprendizaje con tecnología')]:
                    description = f'Prueba web de imágenes — {label}. Imagen ilustrativa CC0 de PxHere; no documenta una actividad real de esta práctica.'
                    photo = next((p for p in photos if p['enrollmentId'] == practice['id'] and p.get('description') == description), None)
                    if photo is None:
                        photo = self.upload('POST', '/api/practice-photos', asset, auth,
                            field='file', data={'enrollmentId': practice['id'],
                            'description': description, 'practiceDate': '2026-10-30'})
                    self.verify(photo['contentUrl'], auth)
                    self.verify(photo['publicContentUrl'], None)
            for report in self.rows('/api/final-reports/me', auth):
                practice = next((p for p in practices if p['id'] == report['enrollmentId']), {})
                if not report.get('letterheadImageUrl') and report['status'] == 'DRAFT' and practice.get('status') == 'APPROVED' and not practice.get('archived'):
                    self.upload('PUT', f"/api/final-reports/{report['id']}", 'unl', auth, payload=True)
                    self.verify(f"/api/final-reports/{report['id']}/letterhead", auth)
        self.save()
        print(f'Finalizado: {len(self.events)} cargas y {len(self.checks)} imágenes verificadas.', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--manifest', required=True, type=Path)
    parser.add_argument('--backup', required=True, type=Path)
    parser.add_argument('--output', required=True, type=Path)
    parser.add_argument('--session-cache', type=Path)
    args = parser.parse_args()
    demo = ImageDemo(args)
    try:
        demo.run()
    finally:
        demo.save()
