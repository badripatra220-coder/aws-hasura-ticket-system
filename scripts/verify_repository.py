#!/usr/bin/env python3
from __future__ import annotations

import json
import pathlib
import sys
import yaml

ROOT = pathlib.Path(__file__).resolve().parents[1]
REQUIRED = [
    'compose.yaml', '.env.example', 'README.md',
    'auth-service/package.json', 'auth-service/Dockerfile',
    'frontend/package.json', 'frontend/Dockerfile',
    'database/01-schema.sql', 'database/03-security.sql',
    'hasura/metadata/metadata.json',
    'kubernetes/base/kustomization.yaml',
    '.github/workflows/ci.yml',
]

errors: list[str] = []
for relative in REQUIRED:
    if not (ROOT / relative).is_file():
        errors.append(f'Missing required file: {relative}')

for relative in ['auth-service/package.json', 'frontend/package.json', 'hasura/metadata/metadata.json']:
    try:
        json.loads((ROOT / relative).read_text(encoding='utf-8'))
    except Exception as exc:
        errors.append(f'Invalid JSON in {relative}: {exc}')

for relative in ['compose.yaml', *[str(path.relative_to(ROOT)) for path in (ROOT / 'kubernetes/base').glob('*.yaml')]]:
    try:
        list(yaml.safe_load_all((ROOT / relative).read_text(encoding='utf-8')))
    except Exception as exc:
        errors.append(f'Invalid YAML in {relative}: {exc}')

for forbidden in ['.env', 'kubernetes/base/secrets.yaml']:
    if (ROOT / forbidden).exists():
        errors.append(f'Forbidden secret file present: {forbidden}')

metadata = json.loads((ROOT / 'hasura/metadata/metadata.json').read_text(encoding='utf-8'))
roles: set[str] = set()
for table in metadata['sources'][0]['tables']:
    for key in ('select_permissions', 'insert_permissions', 'update_permissions', 'delete_permissions'):
        roles.update(permission['role'] for permission in table.get(key, []))
for expected in {'employee', 'support_engineer', 'administrator'}:
    if expected not in roles:
        errors.append(f'Hasura metadata does not define role: {expected}')

frontend_source = '\n'.join(path.read_text(encoding='utf-8') for path in (ROOT / 'frontend/src').rglob('*') if path.is_file())
if 'x-hasura-admin-secret' in frontend_source.lower() or 'HASURA_ADMIN_SECRET' in frontend_source:
    errors.append('Frontend source contains a Hasura admin-secret reference.')

if errors:
    print('\n'.join(f'ERROR: {error}' for error in errors))
    sys.exit(1)

print('Repository configuration checks passed.')
