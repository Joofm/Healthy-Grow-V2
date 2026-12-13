#!/usr/bin/env bash
set -euo pipefail

# Move to project root (parent of setup/) regardless of where this script is called from
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$(dirname "$SCRIPT_DIR")"

echo "=========================================================="
echo "  Healthy Growth - Automated Linux/macOS Setup (Bash)     "
echo "=========================================================="

if command -v python3 >/dev/null 2>&1; then
  PYTHON_BIN="python3"
elif command -v python >/dev/null 2>&1; then
  PYTHON_BIN="python"
else
  echo "Error: Python 3 is not installed." >&2
  exit 1
fi

echo "[1/3] Installing Python dependencies from requirements.txt..."
"$PYTHON_BIN" -m pip install -r requirements.txt

echo "[2/3] Verifying trained ML models (PictoBlox Pose + Face Expression CNN)..."
if [ ! -f "./models/model.weights.bin" ]; then
  echo "Error: Missing models/model.weights.bin" >&2
  exit 1
fi
if [ ! -f "./models/face_expression/facial_expression_model_weights.h5" ]; then
  echo "Error: Missing models/face_expression/facial_expression_model_weights.h5" >&2
  exit 1
fi

echo "[3/3] Running automated test suite..."
"$PYTHON_BIN" ./test/automatic_test.py

echo ""
echo "Setup complete! Start the app with:"
echo "  $PYTHON_BIN run_app.py"
