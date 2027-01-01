#!/usr/bin/env sh
# Weeping Angel doctor for macOS and Linux. Options: sh doctor.sh --help
set -eu
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 18 or newer is required: https://nodejs.org" >&2; exit 1
fi
if [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 18 ]; then
  echo "Node.js 18 or newer is required. Found $(node -v)." >&2; exit 1
fi
if ! command -v git >/dev/null 2>&1; then
  echo "Git is required: https://git-scm.com" >&2; exit 1
fi
exec node "$here/.weeping-angel/wa.mjs" doctor "$@"
