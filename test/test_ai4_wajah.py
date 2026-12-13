import os
import sys
import base64
import unittest
import cv2
import numpy as np

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND_DIR = os.path.join(ROOT_DIR, "python_backend")
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from ai4_ekspresi_wajah import (
    BOBOT_CNN,
    DAFTAR_EMOSI,
    analisis_stamina_wajah,
    analisis_wajah_dari_gambar_bgr,
    prediksi_cnn_48x48,
    reset_riwayat_wajah,
)


class TestAI4EkspresiWajahCNN(unittest.TestCase):
    def setUp(self):
        reset_riwayat_wajah()

    def test_semua_layer_bobot_cnn_dimuat(self):
        expected_layers = [
            "conv2d_1", "conv2d_2", "conv2d_3", "conv2d_4", "conv2d_5",
            "dense_1", "dense_2", "dense_3"
        ]
        for layer in expected_layers:
            self.assertIn(layer, BOBOT_CNN)
        self.assertEqual(len(DAFTAR_EMOSI), 7)

    def test_prediksi_cnn_48x48_mengembalikan_7_probabilitas(self):
        img_dummy = np.full((48, 48), 128, dtype=np.uint8)
        probs = prediksi_cnn_48x48(img_dummy)
        self.assertEqual(probs.shape, (7,))
        self.assertAlmostEqual(float(np.sum(probs)), 1.0, places=5)

    def test_decode_base64_dari_browser(self):
        img_kosong = np.zeros((120, 160, 3), dtype=np.uint8)
        ok, buf = cv2.imencode(".jpg", img_kosong)
        self.assertTrue(ok)
        b64 = "data:image/jpeg;base64," + base64.b64encode(buf.tobytes()).decode("ascii")
        hasil = analisis_stamina_wajah(b64)
        self.assertIsNotNone(hasil)
        self.assertFalse(hasil["wajah_ditemukan"])

    def test_sampel_wajah_asli_bila_tersedia(self):
        sample_dir = os.path.join(ROOT_DIR, "_archive", "face-expresion-master (1)", "face-expresion-master")
        if not os.path.isdir(sample_dir):
            return
        for nama_file, emosi_harapan in [("senang.png", "senang"), ("marah.png", "marah"), ("netral.png", "netral"), ("sedih.png", "sedih")]:
            img = cv2.imread(os.path.join(sample_dir, nama_file))
            hasil = analisis_wajah_dari_gambar_bgr(img, gunakan_smoothing=False)
            self.assertTrue(hasil["wajah_ditemukan"])
            self.assertEqual(hasil["emosi"], emosi_harapan)


if __name__ == "__main__":
    unittest.main()
