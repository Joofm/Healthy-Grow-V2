# ============================================================================
# FILE: run_app.py
# ENTRY POINT UTAMA HEALTHY GROWTH AI HOME GYM
# ============================================================================
# Jalankan dari root repositori:
#   py run_app.py          (Windows)
#   python3 run_app.py     (Linux / macOS)
# Opsi tambahan:
#   py run_app.py --no-browser   (Menjalankan server tanpa membuka browser otomatis)
# ============================================================================

import os
import sys

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.join(ROOT_DIR, "python_backend")

if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from server_utama import jalankan_server


if __name__ == "__main__":
    tanpa_browser = "--no-browser" in sys.argv
    jalankan_server(tanpa_browser=tanpa_browser)
