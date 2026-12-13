# HEALTHY GROWTH

**Healthy Growth** adalah proyek aplikasi web **AI Home Gym** sederhana yang saya buat untuk membantu olahraga di rumah (*Squat*, *Jumping Jack*, dan *Push-Up*) supaya lebih terarah, aman, dan nggak cepat bosan.

Aplikasi ini menggabungkan tampilan web mobile (**HTML, CSS, JavaScript**) dengan **Backend Python (Flask)** yang langsung memanfaatkan kamera dan mikrofon bawaan laptop atau HP. Jadi, tanpa perlu beli sensor tambahan, kamera sudah bisa otomatis menghitung gerakan, mengecek postur tubuh kita benar atau salah, mendengarkan perintah suara, sampai membaca ekspresi wajah.

Biar olahraganya makin semangat kayak main *game*, setiap repetisi yang benar bakal menambah poin dan menaikkan peringkat kebugaran dari **Beginner**, **Active**, **Fit**, sampai **Athlete**.

```text
██╗  ██╗███████╗ █████╗ ██╗  ████████╗██╗  ██╗██╗   ██╗     ██████╗ ██████╗  ██████╗ ██╗    ██╗████████╗██╗  ██╗
██║  ██║██╔════╝██╔══██╗██║  ╚══██╔══╝██║  ██║╚██╗ ██╔╝    ██╔════╝ ██╔══██╗██╔═══██╗██║    ██║╚══██╔══╝██║  ██║
███████║█████╗  ███████║██║     ██║   ███████║ ╚████╔╝     ██║  ███╗██████╔╝██║   ██║██║ █╗ ██║   ██║   ███████║
██╔══██║██╔══╝  ██╔══██║██║     ██║   ██║  ██║  ╚██╔╝      ██║   ██║██╔══██╗██║   ██║██║███╗██║   ██║   ██╔══██║
██║  ██║███████╗██║  ██║███████╗██║   ██║  ██║   ██║       ╚██████╔╝██║  ██║╚██████╔╝╚███╔███╔╝   ██║   ██║  ██║
╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝╚══════╝╚═╝   ╚═╝  ╚═╝   ╚═╝        ╚═════╝ ╚═╝  ╚═╝ ╚═════╝  ╚══╝╚══╝    ╚═╝   ╚═╝  ╚═╝
```

## Fitur Utama

### Hitung Gerakan & Cek Postur Otomatis
- Bisa menghitung 3 jenis olahraga otomatis lewat kamera: **Squat** (*Vitality*), **Jumping Jack** (*Agility*), dan **Push-Up** (*Strength*).
- Dilengkapi model *Machine Learning* yang dilatih sendiri di **PictoBlox** untuk mengecek postur tubuh.
	- Kalau postur tubuh bungkuk atau salah (`PosturSalah`), hitungan repetisi otomatis ditahan biar nggak salah hitung.
	- Ada suara pelatih otomatis yang mengingatkan *"Perbaiki postur tubuh"*.

### Kontrol Suara & Suara Pelatih (Hands-Free)
- Bisa ganti gerakan pakai suara Bahasa Indonesia (*"Squat"*, *"Jumping Jack"*, *"Push Up"*, *"Balik Kamera"*, atau *"Selesai"*) jadi nggak perlu bolak-balik menyentuh layar HP/laptop saat lagi olahraga.
- Ada fitur suara pelatih (*Text-to-Speech*) yang bisa dinyalakan atau dimatikan kapan saja.

### Deteksi Ekspresi Wajah & Sistem Peringkat
- Kamera juga membaca ekspresi wajah (*senang*, *netral*, *kejutan*, *sedih*, *marah*, *takut*, *menjijikkan*) menggunakan model dari [wedexyz/face-expresion](https://github.com/wedexyz/face-expresion) + OpenCV.
	- Kalau selesai olahraga wajah terdeteksi masih segar/senang, dapat **bonus +10 poin**.
- Punya target harian (5 repetisi per gerakan), riwayat latihan, dan 4 tingkat peringkat: **Beginner → Active → Fit → Athlete**.

## Cara Kerja & Alasan Pemilihan Teknologi
Di bagian ini saya rangkum secara singkat bagaimana 4 AI di proyek ini saling terhubung dan kenapa saya menyusun kodenya seperti sekarang.

Aplikasi ini memakai **4 modul AI** yang dipisah per file di folder `/python_backend`:

| Modul AI | Cara Kerja / Library | Fungsinya di Aplikasi |
| --- | --- | --- |
| AI #1 — Penghitung Repetisi | MediaPipe Pose + `math` Python | Mengukur sudut tekukan lutut, bahu, dan siku lalu menghitung 1 gerakan penuh (turun lalu naik) |
| AI #2 — Klasifikasi Postur ML | Model training **PictoBlox** + `NumPy` | Menjadi "wasit postur" (`Netral`, `SquatBenar`, `PushUpBenar`, `PosturSalah`) supaya gerakan yang salah tidak dihitung |
| AI #3 — Perintah Suara | Web Speech API + pencocokan kata Python | Menerjemahkan ucapan Bahasa Indonesia menjadi perintah ganti mode latihan atau simpan sesi |
| AI #4 — Ekspresi Wajah | OpenCV Haar Cascade + Model CNN (`h5py` & `NumPy`) | Mendeteksi kotak wajah dan menebak 7 emosi untuk melihat apakah pengguna masih segar atau mulai lelah |

**Kenapa model PictoBlox dan model Ekspresi Wajah dijalankan pakai NumPy?**
Awalnya model pose dilatih di **PictoBlox** dengan 1.913 foto sampel (akurasi 93,83%), sedangkan model ekspresi wajah memakai file bobot `.h5` dari proyek [wedexyz/face-expresion](https://github.com/wedexyz/face-expresion) yang aslinya memakai TensorFlow versi lama (1.15). Supaya aplikasinya ringan dan tetap jalan lancar di **Python versi terbaru (Python 3.14)** tanpa error instalasi TensorFlow, kedua bobot model tersebut (`models/model.weights.bin` dan `models/face_expression/facial_expression_model_weights.h5`) langsung dibaca dan dihitung menggunakan **NumPy** dan **h5py**. Hasilnya tetap sama akuratnya dan prosesnya cepat banget (kurang dari 15 milidetik per frame).

**Kenapa kode Backend dan Frontend dipisah per file?**
Supaya nggak bingung saat membaca ulang kode atau saat presentasi. Di `/python_backend`, setiap AI punya file sendiri (`ai1` sampai `ai4`) dan disatukan oleh `server_utama.py`. Begitu juga di bagian tampilan: halaman **Login**, **Dashboard**, **Latihan AI**, dan **Riwayat** dipisah masing-masing di folder `/web_ui/pages` (HTML) dan `/js_frontend` (JavaScript), lalu digabungkan otomatis oleh `index.html` dan `app_utama.js`.

**Kenapa server Python menyalakan link HTTP sekaligus HTTPS?**
Browser di HP biasanya memblokir akses kamera kalau dibuka lewat alamat IP `http://` biasa. Karena itu, di `server_utama.py` saya tambahkan library `cryptography` supaya server otomatis membuat link `https://` lokal khusus untuk dibuka dari HP yang terhubung di Wi-Fi/Hotspot yang sama.

## Struktur Folder
```text
.
├── run_app.py                  # File utama untuk menyalakan aplikasi
├── Buka_Healthy_Growth_App.bat # Klik 2x untuk langsung jalan di Windows
├── requirements.txt            # Daftar library Python yang dipakai
├── python_backend/             # Server Flask & 4 file modul AI Python
├── js_frontend/                # Logika JavaScript terpisah per halaman
├── web_ui/                     # Tampilan HTML (folder pages/) & CSS
├── models/                     # File model ML PictoBlox & CNN Ekspresi Wajah
├── setup/                      # Skrip instalasi otomatis (Windows & Linux/Mac)
├── test/                       # Kumpulan tes otomatis untuk cek semua modul AI
└── assets/                     # Gambar diagram, tampilan UI, & grafik evaluasi
```

## Cara Instalasi (Setup)
Pastikan di laptop sudah terinstal **Python 3.10 ke atas**.

Instalasi bisa dilakukan otomatis lewat skrip di folder `/setup`:
- `setup/setup.ps1` untuk Windows (PowerShell).
- `setup/setup.sh` untuk Linux / macOS.

Atau kalau mau instal manual dari folder utama proyek, cukup jalankan perintah ini di terminal:
```shell
py -m pip install -r requirements.txt
```

Untuk mengecek apakah semua modul AI dan file model di folder `/models` sudah terbaca dengan baik, jalankan tes otomatisnya:
```shell
py test/automatic_test.py
```

Kalau muncul tulisan `OK`, berarti aplikasinya sudah siap dipakai.

## Cara Menjalankan (Usage)

Alur singkat cara data bergerak dari kamera sampai ke layar bisa dilihat pada blok diagram di bawah ini:

![block_diagram.png](assets/block_diagram.png)

___
Untuk menjalankan aplikasi, cukup ketik perintah berikut di terminal dari folder utama proyek:
```shell
py run_app.py
```
*(Kalau di Windows, kamu juga tinggal klik 2x file `Buka_Healthy_Growth_App.bat`.)*

Setelah terminal menyala, akan muncul 2 alamat link:
- **Buka di Laptop:** `http://localhost:8080` *(otomatis terbuka di browser)*
- **Buka di HP (Wi-Fi / Hotspot yang sama):** `https://<IP-WiFi-Laptop>:8443` *(di browser HP klik **Lanjutan / Advanced → Lanjutkan / Proceed** sekali agar kamera diizinkan aktif)*

![app_ui_doc.png](assets/app_ui_doc.png)

![flowchart.png](assets/flowchart.png)

___
### Pengujian & Dokumentasi Model
Kalau mau mengetes ulang masing-masing modul AI secara terpisah tanpa membuka browser, bisa langsung jalankan file tes di folder `/test`:
```shell
py test/automatic_test.py
```

Berikut bukti dokumentasi dataset pelatihan PictoBlox (1.913 sampel) beserta hasil evaluasi akurasi modelnya (**93,83%**):

![pictoblox_ml_doc.png](assets/pictoblox_ml_doc.png)

![ml_evaluation.png](assets/ml_evaluation.png)
