import os
import sys
import unittest

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND_DIR = os.path.join(ROOT_DIR, "python_backend")
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from ai1_hitung_repetisi import hitung_sudut_derajat, proses_hitungan_repetisi


def buat_sendi_dummy():
    return [{"x": 0.5, "y": 0.5, "visibility": 0.95} for _ in range(33)]


class TestAI1HitungRepetisi(unittest.TestCase):
    def test_hitung_sudut_90_derajat(self):
        a = {"x": 0.0, "y": 1.0}
        b = {"x": 0.0, "y": 0.0}
        c = {"x": 1.0, "y": 0.0}
        self.assertAlmostEqual(hitung_sudut_derajat(a, b, c), 90.0, places=3)

    def test_squat_valid_menambah_repetisi(self):
        sendi = buat_sendi_dummy()
        # Jongkok (lutut ~90 derajat)
        sendi[23] = {"x": 0.4, "y": 0.5, "visibility": 0.95}
        sendi[25] = {"x": 0.5, "y": 0.5, "visibility": 0.95}
        sendi[27] = {"x": 0.5, "y": 0.8, "visibility": 0.95}
        r_down = proses_hitungan_repetisi(sendi, "SQUAT", "UP", postur_benar=True)
        self.assertEqual(r_down["fase_baru"], "DOWN")
        self.assertFalse(r_down["tambah_rep"])

        # Kembali berdiri tegak (lutut ~180 derajat)
        sendi[23] = {"x": 0.5, "y": 0.2, "visibility": 0.95}
        sendi[25] = {"x": 0.5, "y": 0.5, "visibility": 0.95}
        sendi[27] = {"x": 0.5, "y": 0.8, "visibility": 0.95}
        r_up = proses_hitungan_repetisi(sendi, "SQUAT", "DOWN", postur_benar=True)
        self.assertEqual(r_up["fase_baru"], "UP")
        self.assertTrue(r_up["tambah_rep"])

    def test_squat_postur_salah_dikunci(self):
        sendi = buat_sendi_dummy()
        sendi[23] = {"x": 0.4, "y": 0.5, "visibility": 0.95}
        sendi[25] = {"x": 0.5, "y": 0.5, "visibility": 0.95}
        sendi[27] = {"x": 0.5, "y": 0.8, "visibility": 0.95}
        r_blocked = proses_hitungan_repetisi(sendi, "SQUAT", "UP", postur_benar=False)
        self.assertEqual(r_blocked["fase_baru"], "UP")
        self.assertFalse(r_blocked["tambah_rep"])


if __name__ == "__main__":
    unittest.main()
