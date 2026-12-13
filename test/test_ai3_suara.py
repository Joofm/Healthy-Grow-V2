import os
import sys
import unittest

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND_DIR = os.path.join(ROOT_DIR, "python_backend")
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from ai3_perintah_suara import terjemahkan_perintah_suara


class TestAI3PerintahSuara(unittest.TestCase):
    def test_perintah_gerakan_bahasa_indonesia(self):
        self.assertEqual(terjemahkan_perintah_suara("mulai squat sekarang")["aksi"], "SQUAT")
        self.assertEqual(terjemahkan_perintah_suara("ganti ke jumping jack")["aksi"], "JUMPING_JACK")
        self.assertEqual(terjemahkan_perintah_suara("ayo push up")["aksi"], "PUSH_UP")
        self.assertEqual(terjemahkan_perintah_suara("balik kamera belakang")["aksi"], "BALIK_KAMERA")
        self.assertEqual(terjemahkan_perintah_suara("selesai dan simpan")["aksi"], "SELESAI")

    def test_perintah_kosong_dan_tidak_dikenali(self):
        self.assertEqual(terjemahkan_perintah_suara("")["aksi"], "KOSONG")
        self.assertEqual(terjemahkan_perintah_suara("buka jendela")["aksi"], "TIDAK_DIKENALI")


if __name__ == "__main__":
    unittest.main()
