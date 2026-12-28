set dotenv-load := true

mysql_bin := `if [ -x "/Users/Shared/DBngin/mysql/8.4.7_arm64/bin/mysql" ]; then echo "/Users/Shared/DBngin/mysql/8.4.7_arm64/bin/mysql"; else command -v mysql || echo "mysql"; fi`

default:
    @just --list

install:
    bun install

dev:
    bun run dev

dev-api:
    bun run dev:api

dev-web:
    bun run dev:web

build:
    bun run build

test:
    bun run test

typecheck:
    bun run typecheck

db-check:
    #!/usr/bin/env bash
    set -euo pipefail
    MYSQL="{{mysql_bin}}"
    ARGS=(-h "${DB_HOST:-127.0.0.1}" -P "${DB_PORT:-3306}" -u "${DB_USER:-root}")
    if [ -n "${DB_PASSWORD:-}" ]; then ARGS+=(-p"${DB_PASSWORD}"); fi
    "$MYSQL" "${ARGS[@]}" -e "SELECT VERSION() AS mysql_version, DATABASE() AS current_db;"

db-init:
    #!/usr/bin/env bash
    set -euo pipefail
    MYSQL="{{mysql_bin}}"
    ARGS=(-h "${DB_HOST:-127.0.0.1}" -P "${DB_PORT:-3306}" -u "${DB_USER:-root}")
    if [ -n "${DB_PASSWORD:-}" ]; then ARGS+=(-p"${DB_PASSWORD}"); fi
    "$MYSQL" "${ARGS[@]}" < db/schema.sql
    "$MYSQL" "${ARGS[@]}" "${DB_NAME:-gym_management}" < db/seed.sql
    echo "Database '${DB_NAME:-gym_management}' initialized and seeded."

db-reset:
    #!/usr/bin/env bash
    set -euo pipefail
    MYSQL="{{mysql_bin}}"
    ARGS=(-h "${DB_HOST:-127.0.0.1}" -P "${DB_PORT:-3306}" -u "${DB_USER:-root}")
    if [ -n "${DB_PASSWORD:-}" ]; then ARGS+=(-p"${DB_PASSWORD}"); fi
    "$MYSQL" "${ARGS[@]}" -e "DROP DATABASE IF EXISTS \`${DB_NAME:-gym_management}\`;"
    just db-init

db-open:
    open "mysql://${DB_USER:-root}@${DB_HOST:-127.0.0.1}:${DB_PORT:-3306}/${DB_NAME:-gym_management}"
