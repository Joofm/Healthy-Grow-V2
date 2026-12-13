import os
import sys
import unittest
import numpy as np

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND_DIR = os.path.join(ROOT_DIR, "python_backend")
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from ai2_klasifikasi_postur_ml import (
    BOBOT_W1,
    BIAS_B1,
    BOBOT_W2,
    DAFTAR_KELAS_POSE,
    fungsi_softmax,
    prediksi_postur_ml,
)


class TestAI2PosturML(unittest.TestCase):
    def test_dimensi_bobot_neural_network_pictoblox(self):
        self.assertEqual(BOBOT_W1.shape, (34, 1024))
        self.assertEqual(BIAS_B1.shape, (1024,))
        self.assertEqual(BOBOT_W2.shape, (1024, 4))
        self.assertEqual(DAFTAR_KELAS_POSE, ["Netral", "SquatBenar", "PushUpBenar", "PosturSalah"])

    def test_softmax_berjumlah_satu(self):
        probs = fungsi_softmax(np.array([1.2, 3.4, -0.5, 0.2], dtype=np.float32))
        self.assertAlmostEqual(float(np.sum(probs)), 1.0, places=5)

    def test_prediksi_mengembalikan_struktur_lengkap(self):
        sendi = [{"x": 0.5, "y": 0.4, "visibility": 0.95} for _ in range(33)]
        hasil = prediksi_postur_ml(sendi, mode_latihan="SQUAT", kamera_mirror=True)
        self.assertIn(hasil["nama_kelas"], DAFTAR_KELAS_POSE)
        self.assertGreaterEqual(hasil["persen_yakin"], 0)
        self.assertLessEqual(hasil["persen_yakin"], 100)
        self.assertTrue(hasil["hitung_frame"])


if __name__ == "__main__":
    unittest.main()
