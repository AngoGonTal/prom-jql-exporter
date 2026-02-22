#!/usr/bin/env sh
set -eu

echo "[entrypoint] Starting Jira JQL Prometheus Exporter"

# ------------------------------------------------------------
# Pflicht-ENV prüfen
# ------------------------------------------------------------
: "${JIRA_BASE_URL:?JIRA_BASE_URL is required}"
: "${JIRA_TOKEN:?JIRA_TOKEN is required}"
: "${EXPORTER_CONFIG:?EXPORTER_CONFIG is required}"

# ------------------------------------------------------------
# Default-Werte
# ------------------------------------------------------------
export NODE_ENV="${NODE_ENV:-production}"
export LOG_LEVEL="${LOG_LEVEL:-info}"
export PORT="${PORT:-9469}"

# ------------------------------------------------------------
# Config-Datei prüfen
# ------------------------------------------------------------
if [ ! -f "$EXPORTER_CONFIG" ]; then
  echo "[entrypoint] ERROR: Config file not found: $EXPORTER_CONFIG" >&2
  exit 1
fi

# ------------------------------------------------------------
# Optional: config dump (debug)
# ------------------------------------------------------------
if [ "${DUMP_CONFIG:-false}" = "true" ]; then
  echo "[entrypoint] Using config:"
  sed 's/token: .*/token: ***REDACTED***/' "$EXPORTER_CONFIG"
fi

# ------------------------------------------------------------
# Exec Node (PID 1)
# ------------------------------------------------------------
exec node src/index.js

