#!/usr/bin/env python3
"""Verificación HTTP de API, control de acceso y recursos del frontend."""
import argparse
import hashlib
import json
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from pathlib import Path


class Assets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        value = attrs.get('src') if tag == 'script' else attrs.get('href') if tag == 'link' else None
        if value:
            self.urls.append(value)


def request(url):
    try:
        with urllib.request.urlopen(url, timeout=20) as response:
            return response.status, response.headers, response.read()
    except urllib.error.HTTPError as error:
        return error.code, error.headers, error.read()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('base', help='https://www.loxasmart.com/_2627_PC01 o http://127.0.0.1:PUERTO')
    parser.add_argument('--api-only', action='store_true')
    parser.add_argument('--frontend-dir', type=Path)
    args = parser.parse_args()
    base = args.base.rstrip('/')
    status, headers, body = request(base + '/api/public/institutional-defaults')
    assert status == 200 and 'application/json' in headers.get('Content-Type', ''), 'API pública no disponible'
    assert isinstance(json.loads(body), dict), 'Respuesta institucional inválida'
    status, _, _ = request(base + '/api/account/me')
    assert status in (401, 403), 'Endpoint privado sin protección'
    print('API pública JSON y protección de cuenta: correctas')
    if args.api_only:
        return
    status, headers, body = request(base + '/')
    assert status == 200 and 'text/html' in headers.get('Content-Type', ''), 'Frontend no disponible'
    if args.frontend_dir:
        assert body == (args.frontend_dir / 'index.html').read_bytes(), 'HTML publicado difiere de la versión'
    assets = Assets()
    assets.feed(body.decode('utf-8'))
    assert assets.urls and any('.js' in url for url in assets.urls), 'No hay scripts en el HTML'
    prefix = urllib.parse.urlsplit(base).path + '/'
    for asset in assets.urls:
        url = urllib.parse.urljoin(base + '/', asset)
        path = urllib.parse.urlsplit(url).path
        assert path.startswith(prefix), f'Recurso fuera de la subruta: {path}'
        status, headers, data = request(url)
        assert status == 200 and data, f'Recurso no disponible: {path}'
        assert 'text/html' not in headers.get('Content-Type', ''), f'HTML recibido para un recurso: {path}'
        if args.frontend_dir:
            local = args.frontend_dir / path[len(prefix):]
            assert local.is_file() and hashlib.sha256(data).digest() == hashlib.sha256(local.read_bytes()).digest(), f'Recurso diferente: {path}'
    print(f'Frontend y {len(assets.urls)} recursos bajo la subruta: correctos')


if __name__ == '__main__':
    main()
