// ============================================================================
// FILE: js_frontend/app_utama.js
// PENGGABUNG UTAMA 4 HALAMAN FRONTEND HEALTHY GROWTH
// ============================================================================
// Cara kerja penggabungan:
// 1. Memuat 4 file tampilan HTML terpisah dari folder pages/:
//      - pages/halaman_login.html      -> dimasukkan ke #login-view
//      - pages/halaman_dashboard.html  -> dimasukkan ke #tab-dashboard
//      - pages/halaman_latihan_ai.html -> dimasukkan ke #tab-workout
//      - pages/halaman_riwayat.html    -> dimasukkan ke #tab-history
// 2. Menghubungkan 4 file logika JavaScript terpisah (folder js_frontend/):
//      - js_frontend/page_login.js
//      - js_frontend/page_dashboard.js
//      - js_frontend/page_latihan_ai.js
//      - js_frontend/page_riwayat.js
// 3. Mengatur perpindahan tab navigasi bawah, pop-up Pengaturan, & pop-up Naik Rank.
// ============================================================================

import { panggilPythonAPI, tampilkanToast } from "./helper_api.js";
import { inisialisasiHalamanLogin, kosongkanInputLogin } from "./page_login.js";
import { renderHalamanDashboard } from "./page_dashboard.js";
import {
  inisialisasiHalamanLatihan,
  perbaruiIkonSuara,
  matikanKameraJikaAktif
} from "./page_latihan_ai.js";
import { inisialisasiHalamanRiwayat, renderHalamanRiwayat } from "./page_riwayat.js";

// Data profil aktif yang diterima dari Backend Python
let profilAktif = {
  namaUser: "",
  totalPoin: 0,
  totalSquat: 0,
  totalJJ: 0,
  totalPushup: 0,
  ttsEnabled: true,
  history: []
};

let rankAktif = {
  key: "BEGINNER",
  name: "BEGINNER",
  emoji: "🌱",
  min: 0,
  nextMin: 50,
  nextName: "Active",
  desc: "Langkah awal menuju kebiasaan sehat"
};

let targetHarianRep = 5;

/**
 * Mengambil file HTML dari folder pages/ dan memasukkannya ke wadah di index.html.
 */
async function muatPotonganHalaman(idWadah, jalurFileHTML) {
  const respon = await fetch(jalurFileHTML);
  if (!respon.ok) {
    throw new Error(`Gagal memuat halaman ${jalurFileHTML}`);
  }
  const isiHTML = await respon.text();
  document.getElementById(idWadah).innerHTML = isiHTML;
}

/**
 * Mengatur perpindahan 3 tab navigasi bawah (Dashboard, Latihan AI, Riwayat).
 */
function pindahTab(idTab) {
  document.querySelectorAll(".nav-item").forEach((tombol) => {
    tombol.classList.toggle("active", tombol.dataset.tab === idTab);
  });
  document.querySelectorAll(".tab-pane").forEach((panel) => {
    panel.classList.toggle("active", panel.id === idTab);
  });

  if (idTab !== "tab-workout") {
    matikanKameraJikaAktif();
  }
}

/**
 * Memperbarui semua halaman UI berdasarkan data terbaru dari Backend Python.
 */
function perbaruiSemuaHalaman() {
  const loginView = document.getElementById("login-view");
  const appView = document.getElementById("app-view");

  if (!profilAktif.namaUser) {
    loginView.classList.add("active");
    appView.classList.remove("active");
    matikanKameraJikaAktif();
    return;
  }

  loginView.classList.remove("active");
  appView.classList.add("active");

  document.getElementById("label-sapaan").textContent = `Halo, ${profilAktif.namaUser}!`;
  perbaruiIkonSuara(profilAktif.ttsEnabled);

  // Perbarui masing-masing halaman menggunakan file modulnya sendiri
  renderHalamanDashboard(profilAktif, rankAktif, targetHarianRep);
  renderHalamanRiwayat(profilAktif.history);
}

/**
 * Menerapkan respons JSON dari server Python & menampilkan pop-up Naik Peringkat.
 */
function terapkanResponsPython(res, tampilkanFeedbackSesi = false) {
  profilAktif = res.profil;
  rankAktif = res.rank;
  targetHarianRep = res.targetHarianRep || 5;
  perbaruiSemuaHalaman();

  if (tampilkanFeedbackSesi) {
    if (res.naikRank && res.rankBaru) {
      document.getElementById("rankup-emoji").textContent = res.rankBaru.emoji;
      document.getElementById("rankup-title").textContent = res.rankBaru.name;
      document.getElementById("rankup-msg").textContent =
        res.rankBaru.key === "ATHLETE"
          ? "Selamat! Kamu telah mencapai peringkat tertinggi ATHLETE di Healthy Growth!"
          : `Luar biasa, ${profilAktif.namaUser}! Kamu naik dari ${res.rankLama.name} ke ${res.rankBaru.name}.`;
      document.getElementById("rankup-modal").classList.remove("hidden");
    } else if (res.poinDidapat) {
      tampilkanToast(`✅ Sesi tersimpan: +${res.poinDidapat} Poin!`);
    }
  }
}

async function aksiResetProgress() {
  document.getElementById("settings-modal").classList.add("hidden");
  const res = await panggilPythonAPI("/api/reset", "POST");
  terapkanResponsPython(res);
  tampilkanToast("🔄 Progress berhasil di-reset ke 0 (Beginner)!");
}

/**
 * Menjalankan aplikasi: gabungkan 4 halaman HTML -> aktifkan 4 modul JS -> muat profil.
 */
async function mulaiAplikasi() {
  // 1. Gabungkan ke-4 file tampilan HTML ke dalam index.html
  await Promise.all([
    muatPotonganHalaman("login-view", "./pages/halaman_login.html"),
    muatPotonganHalaman("tab-dashboard", "./pages/halaman_dashboard.html"),
    muatPotonganHalaman("tab-workout", "./pages/halaman_latihan_ai.html"),
    muatPotonganHalaman("tab-history", "./pages/halaman_riwayat.html")
  ]);

  // 2. Aktifkan logika JavaScript untuk masing-masing halaman
  inisialisasiHalamanLogin({
    onLoginBerhasil: (res) => terapkanResponsPython(res)
  });

  inisialisasiHalamanLatihan({
    getProfil: () => profilAktif,
    onSesiTersimpan: (res) => {
      pindahTab("tab-dashboard");
      terapkanResponsPython(res, true);
    },
    onUbahSuara: async (ttsEnabled) => {
      profilAktif.ttsEnabled = ttsEnabled;
      await panggilPythonAPI("/api/pengaturan-suara", "POST", { ttsEnabled });
      tampilkanToast(ttsEnabled ? "🔊 Suara Pelatih AI Aktif" : "🔇 Suara Pelatih AI Dimatikan");
    }
  });

  inisialisasiHalamanRiwayat({
    onKlikReset: aksiResetProgress
  });

  // 3. Pasang tombol navigasi bawah (Dashboard, Latihan AI, Riwayat)
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => pindahTab(btn.dataset.tab));
  });

  // 4. Pasang event pop-up Pengaturan & pop-up Naik Peringkat
  const settingsModal = document.getElementById("settings-modal");
  document.getElementById("btn-open-settings").addEventListener("click", () => settingsModal.classList.remove("hidden"));
  document.getElementById("btn-close-settings").addEventListener("click", () => settingsModal.classList.add("hidden"));
  settingsModal.addEventListener("click", (e) => {
    if (e.target === settingsModal) settingsModal.classList.add("hidden");
  });

  document.getElementById("btn-simulate").addEventListener("click", async () => {
    settingsModal.classList.add("hidden");
    const res = await panggilPythonAPI("/api/simulasi", "POST");
    terapkanResponsPython(res, true);
  });

  document.getElementById("btn-reset-all").addEventListener("click", aksiResetProgress);

  document.getElementById("btn-logout").addEventListener("click", async () => {
    settingsModal.classList.add("hidden");
    const res = await panggilPythonAPI("/api/logout", "POST");
    kosongkanInputLogin();
    terapkanResponsPython(res);
  });

  document.getElementById("btn-close-rankup").addEventListener("click", () => {
    document.getElementById("rankup-modal").classList.add("hidden");
  });

  // 5. Ambil profil tersimpan dari Backend Python saat aplikasi dibuka
  try {
    const res = await panggilPythonAPI("/api/profil", "GET");
    terapkanResponsPython(res);
  } catch (_) {
    perbaruiSemuaHalaman();
  }
}

mulaiAplikasi();
