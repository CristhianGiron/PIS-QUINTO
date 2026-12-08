#!/usr/bin/env python3
"""Ejecutar en una terminal privada del servidor; nunca acepta secretos por argumentos."""
import getpass
import os
from pathlib import Path
import secrets
import subprocess
import tempfile

os.umask(0o077)
config = Path.home() / '.config/sgp-pc01'
config.mkdir(mode=0o700, parents=True, exist_ok=True)
if (config / 'db-password.cred').exists() or (config / 'jwt-secret.cred').exists():
    raise SystemExit('Las credenciales ya existen. La rotación requiere un procedimiento separado.')
help_text = subprocess.check_output(['systemd-creds', '--help'], text=True)
if '--user' not in help_text:
    raise SystemExit('systemd-creds no ofrece cifrado de usuario. Solicitar un proveedor de secretos al administrador.')
password = getpass.getpass('Contraseña MySQL (entrada oculta): ')
if not password or '\n' in password or '\r' in password:
    raise SystemExit('Contraseña vacía o no admitida.')
pending = []
try:
    for name, value in [('db-password', password), ('jwt-secret', secrets.token_urlsafe(64))]:
        descriptor, target = tempfile.mkstemp(prefix='.credential-', dir=config)
        os.close(descriptor)
        pending.append(Path(target))
        result = subprocess.run(['systemd-creds', '--user', '--name=' + name, 'encrypt', '-', target],
                                input=value.encode(), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        if result.returncode:
            raise SystemExit('No se pudo cifrar la credencial. Revisar compatibilidad del gestor de usuario.')
    for target, name in zip(pending, ['db-password', 'jwt-secret']):
        target.replace(config / (name + '.cred'))
finally:
    for target in pending:
        target.unlink(missing_ok=True)
print('Credenciales cifradas preparadas; no se guardó la contraseña en texto plano.')
