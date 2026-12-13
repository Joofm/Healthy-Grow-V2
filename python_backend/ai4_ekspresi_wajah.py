# ============================================================================
# FILE: python_backend/ai4_ekspresi_wajah.py
# TEKNOLOGI AI KE-4: PENGENALAN EKSPRESI WAJAH CNN (OPENCV + MODEL FER-2013)
# ============================================================================
# Adaptasi dari repositori: https://github.com/wedexyz/face-expresion
# Library yang dipakai:
# - cv2 (OpenCV)      : Mendeteksi kotak wajah memakai Haar Cascade & ubah ke 48x48 grayscale
# - h5py              : Membaca bobot model CNN dari file facial_expression_model_weights.h5
# - numpy             : Menjalankan lapisan CNN (Conv2D, Pooling, Dense, Softmax) secara cepat
# - base64            : Membaca potongan gambar kamera yang dikirim dari browser
# - collections.deque : Menstabilkan hasil prediksi 3 frame terakhir agar tidak berkedip
#
# 7 Kelas Ekspresi Model CNN:
#   0: marah | 1: menjijikkan | 2: takut | 3: senang | 4: sedih | 5: kejutan | 6: netral
# ============================================================================

import os
import base64
from collections import deque

import cv2
import h5py
import numpy as np
from numpy.lib.stride_tricks import sliding_window_view

# Daftar 7 emosi sesuai urutan model wedexyz/face-expresion
DAFTAR_EMOSI = ("marah", "menjijikkan", "takut", "senang", "sedih", "kejutan", "netral")

# Pemetaan tampilan emoji & status stamina untuk sistem bonus poin Healthy Growth
INFO_EMOSI = {
    "senang":      {"emoji": "😄", "nama": "Senang",      "lelah": 0},
    "netral":      {"emoji": "😊", "nama": "Netral",      "lelah": 0},
    "kejutan":     {"emoji": "😮", "nama": "Kejutan",     "lelah": 0},
    "sedih":       {"emoji": "😔", "nama": "Sedih",       "lelah": 1},
    "marah":       {"emoji": "😠", "nama": "Marah",       "lelah": 1},
    "takut":       {"emoji": "😨", "nama": "Takut",       "lelah": 1},
    "menjijikkan": {"emoji": "😖", "nama": "Menjijikkan", "lelah": 1},
}

LOKASI_FOLDER_INI = os.path.dirname(os.path.abspath(__file__))
FOLDER_MODEL_WAJAH = os.path.join(LOKASI_FOLDER_INI, "..", "models", "face_expression")
FILE_HAAR_CASCADE = os.path.join(FOLDER_MODEL_WAJAH, "haarcascade_frontalface_default.xml")
FILE_BOBOT_H5 = os.path.join(FOLDER_MODEL_WAJAH, "facial_expression_model_weights.h5")

# Muat detektor wajah OpenCV Haar Cascade
face_cascade = cv2.CascadeClassifier(FILE_HAAR_CASCADE)


# ----------------------------------------------------------------------------
# 1. MUAT BOBOT CNN DARI FILE H5 (facial_expression_model_weights.h5)
# ----------------------------------------------------------------------------
def _muat_bobot_cnn(path_h5):
    bobot = {}
    with h5py.File(path_h5, "r") as f:
        for nama_layer in [
            "conv2d_1", "conv2d_2", "conv2d_3", "conv2d_4", "conv2d_5",
            "dense_1", "dense_2", "dense_3"
        ]:
            grup = f[nama_layer][nama_layer]
            bobot[nama_layer] = (
                np.array(grup["kernel:0"], dtype=np.float32),
                np.array(grup["bias:0"], dtype=np.float32),
            )
    return bobot


BOBOT_CNN = _muat_bobot_cnn(FILE_BOBOT_H5)

# Menyimpan 3 probabilitas prediksi terakhir agar tampilan emosi di HUD stabil
riwayat_probabilitas = deque(maxlen=3)


def reset_riwayat_wajah():
    """Mengosongkan riwayat prediksi emosi saat memulai sesi latihan baru."""
    riwayat_probabilitas.clear()


# ----------------------------------------------------------------------------
# 2. OPERASI INTI CNN DENGAN NUMPY (SESUAI facial_expression_model_structure.json)
# ----------------------------------------------------------------------------
def _conv2d_relu(x, kernel, bias):
    """Lapisan Conv2D (padding='valid', strides=1) + aktivasi ReLU."""
    kh, kw, in_c, out_c = kernel.shape
    jendela = sliding_window_view(x, (kh, kw), axis=(0, 1))  # (out_h, out_w, in_c, kh, kw)
    out_h, out_w = jendela.shape[0], jendela.shape[1]
    kolom = jendela.transpose(0, 1, 3, 4, 2).reshape(out_h * out_w, kh * kw * in_c)
    hasil = kolom @ kernel.reshape(kh * kw * in_c, out_c) + bias
    return np.maximum(0.0, hasil).reshape(out_h, out_w, out_c)


def _max_pool2d(x, pool_size, stride):
    """Lapisan MaxPooling2D (padding='valid')."""
    jendela = sliding_window_view(x, (pool_size, pool_size), axis=(0, 1))[::stride, ::stride]
    return np.max(jendela, axis=(3, 4))


def _avg_pool2d(x, pool_size, stride):
    """Lapisan AveragePooling2D (padding='valid')."""
    jendela = sliding_window_view(x, (pool_size, pool_size), axis=(0, 1))[::stride, ::stride]
    return np.mean(jendela, axis=(3, 4))


def _softmax(skor):
    geser = skor - np.max(skor)
    eks = np.exp(geser)
    return eks / np.sum(eks)


def prediksi_cnn_48x48(gambar_gray_48):
    """
    Menjalankan arsitektur CNN 5-Conv + 3-Dense pada gambar wajah grayscale 48x48.
    Mengembalikan array probabilitas 7 kelas emosi.
    """
    x = (gambar_gray_48.astype(np.float32) / 255.0).reshape(48, 48, 1)

    # Blok Konvolusi 1
    x = _conv2d_relu(x, *BOBOT_CNN["conv2d_1"])       # -> (44, 44, 64)
    x = _max_pool2d(x, pool_size=5, stride=2)         # -> (20, 20, 64)

    # Blok Konvolusi 2
    x = _conv2d_relu(x, *BOBOT_CNN["conv2d_2"])       # -> (18, 18, 64)
    x = _conv2d_relu(x, *BOBOT_CNN["conv2d_3"])       # -> (16, 16, 64)
    x = _avg_pool2d(x, pool_size=3, stride=2)         # -> (7, 7, 64)

    # Blok Konvolusi 3
    x = _conv2d_relu(x, *BOBOT_CNN["conv2d_4"])       # -> (5, 5, 128)
    x = _conv2d_relu(x, *BOBOT_CNN["conv2d_5"])       # -> (3, 3, 128)
    x = _avg_pool2d(x, pool_size=3, stride=2)         # -> (1, 1, 128)

    # Flatten -> 3 Lapisan Dense -> Softmax 7 Emosi
    v = x.reshape(-1)                                 # -> (128,)
    w1, b1 = BOBOT_CNN["dense_1"]
    v = np.maximum(0.0, v @ w1 + b1)                  # -> (1024,)
    w2, b2 = BOBOT_CNN["dense_2"]
    v = np.maximum(0.0, v @ w2 + b2)                  # -> (1024,)
    w3, b3 = BOBOT_CNN["dense_3"]
    return _softmax(v @ w3 + b3)                      # -> (7,)


# ----------------------------------------------------------------------------
# 3. FUNGSI UTAMA DETEKSI WAJAH (OPENCV HAAR) & KLASIFIKASI EKSPRESI
# ----------------------------------------------------------------------------
def analisis_wajah_dari_gambar_bgr(gambar_bgr, gunakan_smoothing=True):
    """
    Mendeteksi wajah pada frame OpenCV BGR dengan Haar Cascade, memotong ke 48x48
    grayscale, lalu memprediksi 7 ekspresi dengan model CNN.
    """
    if gambar_bgr is None or gambar_bgr.size == 0:
        return None

    tinggi, lebar = gambar_bgr.shape[:2]
    gray = cv2.cvtColor(gambar_bgr, cv2.COLOR_BGR2GRAY)

    # Deteksi wajah persis seperti facial-expression-recognition-from-stream.py
    wajah_terdeteksi = face_cascade.detectMultiScale(gray, 1.3, 5)
    if len(wajah_terdeteksi) == 0:
        # Coba parameter sedikit lebih sensitif jika pengguna berdiri agak jauh saat olahraga
        wajah_terdeteksi = face_cascade.detectMultiScale(gray, 1.15, 4, minSize=(28, 28))

    if len(wajah_terdeteksi) == 0:
        return {
            "wajah_ditemukan": False,
            "emosi": "netral",
            "persen_yakin": 0,
            "status_lelah": 0,
            "label_hud": "😊 Wajah: Cari Wajah...",
            "kotak_wajah": None,
        }

    # Ambil wajah terbesar yang paling dekat dengan kamera
    x, y, w, h = max(wajah_terdeteksi, key=lambda b: int(b[2]) * int(b[3]))
    potongan_wajah = gray[int(y):int(y + h), int(x):int(x + w)]
    wajah_48 = cv2.resize(potongan_wajah, (48, 48))

    probabilitas = prediksi_cnn_48x48(wajah_48)
    if gunakan_smoothing:
        riwayat_probabilitas.append(probabilitas)
        prob_akhir = np.mean(riwayat_probabilitas, axis=0)
    else:
        prob_akhir = probabilitas

    indeks_tertinggi = int(np.argmax(prob_akhir))
    kode_emosi = DAFTAR_EMOSI[indeks_tertinggi]
    persen_yakin = int(round(float(prob_akhir[indeks_tertinggi]) * 100))
    info = INFO_EMOSI[kode_emosi]

    return {
        "wajah_ditemukan": True,
        "emosi": kode_emosi,
        "persen_yakin": persen_yakin,
        "status_lelah": info["lelah"],
        "label_hud": f"{info['emoji']} {info['nama']} ({persen_yakin}%)",
        "kotak_wajah": {
            "x": round(float(x) / lebar, 4),
            "y": round(float(y) / tinggi, 4),
            "w": round(float(w) / lebar, 4),
            "h": round(float(h) / tinggi, 4),
        },
    }


def analisis_stamina_wajah(frame_base64):
    """
    Menerima gambar kamera format base64 JPEG (data:image/jpeg;base64,...) dari
    browser lalu menganalisis ekspresi wajah dengan OpenCV + CNN.
    """
    if not frame_base64 or not isinstance(frame_base64, str):
        return None

    try:
        bagian_data = frame_base64.split(",", 1)[1] if "," in frame_base64 else frame_base64
        data_bytes = base64.b64decode(bagian_data)
        arr = np.frombuffer(data_bytes, dtype=np.uint8)
        gambar_bgr = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        return analisis_wajah_dari_gambar_bgr(gambar_bgr, gunakan_smoothing=True)
    except Exception:
        return None
