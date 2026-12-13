import os
import sys
import tempfile
import unittest

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND_DIR = os.path.join(ROOT_DIR, "python_backend")
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import server_utama


class TestServerFlaskAPI(unittest.TestCase):
    def setUp(self):
        self.orig_db = server_utama.FILE_DATABASE
        self.tmp_dir = tempfile.TemporaryDirectory()
        server_utama.FILE_DATABASE = os.path.join(self.tmp_dir.name, "test_db.json")
        self.client = server_utama.app.test_client()

    def tearDown(self):
        server_utama.FILE_DATABASE = self.orig_db
        self.tmp_dir.cleanup()

    def test_rute_halaman_dan_aset_frontend(self):
        rute = [
            "/",
            "/styles.css",
            "/pages/halaman_login.html",
            "/pages/halaman_dashboard.html",
            "/pages/halaman_latihan_ai.html",
            "/pages/halaman_riwayat.html",
            "/js_frontend/app_utama.js",
            "/js_frontend/helper_api.js",
            "/js_frontend/page_login.js",
            "/js_frontend/page_dashboard.js",
            "/js_frontend/page_latihan_ai.js",
            "/js_frontend/page_riwayat.js",
        ]
        for r in rute:
            resp = self.client.get(r)
            self.assertEqual(resp.status_code, 200, f"Gagal memuat rute {r}")

    def test_alur_login_simpan_sesi_dan_naik_rank(self):
        r_login = self.client.post("/api/login", json={"nama": "Atlet Uji"})
        self.assertEqual(r_login.status_code, 200)
        self.assertEqual(r_login.get_json()["profil"]["namaUser"], "Atlet Uji")
        self.assertEqual(r_login.get_json()["rank"]["key"], "BEGINNER")

        # 5 repetisi + wajah segar = 60 poin -> naik ke ACTIVE!
        r_sesi = self.client.post(
            "/api/simpan-sesi",
            json={"squat": 2, "jj": 2, "pushup": 1, "akurasi": 95, "fatigue": 0, "source": "Test"},
        )
        self.assertEqual(r_sesi.status_code, 200)
        body = r_sesi.get_json()
        self.assertEqual(body["poinDidapat"], 60)
        self.assertTrue(body["naikRank"])
        self.assertEqual(body["rank"]["key"], "ACTIVE")

        r_voice = self.client.post("/api/perintah-suara", json={"teks": "mulai push up"})
        self.assertEqual(r_voice.get_json()["aksi"], "PUSH_UP")


if __name__ == "__main__":
    unittest.main()
