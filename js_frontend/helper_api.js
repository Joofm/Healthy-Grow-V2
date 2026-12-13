// ============================================================================
// FILE: js_frontend/helper_api.js
// ALAT BANTU BERSAMA (PENGHUBUNG API PYTHON, SUARA PELATIH, & TOAST)
// ============================================================================
// File ini dipakai bersama oleh ke-4 halaman (Login, Dashboard, Latihan AI, Riwayat)
// supaya tidak perlu menulis ulang kode fetch API atau notifikasi di setiap file.
// ============================================================================

let timerToast = null;

/**
 * Mengirim permintaan (GET / POST) ke server Backend Python (Flask).
 */
export async function panggilPythonAPI(url, method = "GET", dataObj = null) {
  const opsi = { method, headers: {} };
  if (dataObj !== null) {
    opsi.headers["Content-Type"] = "application/json";
    opsi.body = JSON.stringify(dataObj);
  }
  const res = await fetch(url, opsi);
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || `HTTP ${res.status}`);
  }
  return json;
}

/**
 * Menampilkan pesan notifikasi kecil di bagian bawah layar selama 3 detik.
 */
export function tampilkanToast(pesan) {
  const toastEl = document.getElementById("toast");
  if (!toastEl) return;
  toastEl.textContent = pesan;
  toastEl.classList.remove("hidden");
  clearTimeout(timerToast);
  timerToast = setTimeout(() => toastEl.classList.add("hidden"), 3000);
}

/**
 * Membacakan suara pelatih AI dalam Bahasa Indonesia (Text-to-Speech).
 */
export function bicaraSuara(teks, potongAntrean = false, ttsAktif = true, sedangDengarSuara = false) {
  if (!ttsAktif || sedangDengarSuara || !("speechSynthesis" in window)) return;
  try {
    if (potongAntrean) window.speechSynthesis.cancel();
    const ucapan = new SpeechSynthesisUtterance(String(teks));
    ucapan.lang = "id-ID";
    ucapan.rate = 1.06;
    window.speechSynthesis.speak(ucapan);
  } catch (_) {}
}
