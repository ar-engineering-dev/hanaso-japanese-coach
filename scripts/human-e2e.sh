#!/usr/bin/env bash
# Human-like E2E gate (docs/human-e2e.md): real page, real clicks/typing,
# coherent-answer + visible lip-sync assertions, screenshots in e2e-artifacts/.
set -euo pipefail
cd "$(dirname "$0")/.."
node scripts/human-e2e.mjs
