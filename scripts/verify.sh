#!/usr/bin/env sh
set -eu
npm --prefix auth-service ci --no-audit --no-fund
npm --prefix frontend ci --no-audit --no-fund
npm run verify
python3 scripts/verify_repository.py
