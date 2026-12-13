// ============================================================================
// FILE: js_frontend/page_riwayat.js
// LOGIKA KHUSUS HALAMAN RIWAYAT SESI LATIHAN (pages/halaman_riwayat.html)
// ============================================================================
// Tugas file ini:
// 1. Menampilkan daftar kartu riwayat latihan (waktu, poin, squat, JJ, push-up,
//    akurasi postur ML, dan kondisi wajah segar/lelah).
// 2. Menghubungkan tombol "Reset Demo" di halaman Riwayat.
// ============================================================================

function amankanTeksHTML(teks) {
  return String(teks).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

export function inisialisasiHalamanRiwayat({ onKlikReset }) {
  const btnResetInline = document.getElementById("btn-reset-inline");
  if (btnResetInline) {
    btnResetInline.addEventListener("click", onKlikReset);
  }
}

export function renderHalamanRiwayat(daftarRiwayat) {
  const historyList = document.getElementById("history-list");
  if (!historyList) return;

  const list = daftarRiwayat || [];
  if (!list.length) {
    historyList.innerHTML = `
      <div class="card empty-state">
        <span class="empty-emoji">📋</span>
        <h5>Belum Ada Riwayat Sesi</h5>
        <p>Buka tab Latihan AI untuk mulai berolahraga langsung dengan kamera!</p>
      </div>
    `;
    return;
  }

  historyList.innerHTML = list
    .map(
      (item) => `
      <div class="card history-card">
        <div class="history-top">
          <span class="history-time">${amankanTeksHTML(item.source)} • ${amankanTeksHTML(item.time)}</span>
          <span class="history-pts">+${item.points} Poin</span>
        </div>
        <div class="history-Chips">
          <span class="h-chip">💚 Squat: ${item.squat}</span>
          <span class="h-chip">⚡ JJ: ${item.jj}</span>
          <span class="h-chip">💪 Push-Up: ${item.pushup}</span>
          <span class="h-chip">🧠 Postur: ${item.accuracy}%</span>
          <span class="h-chip">${item.fatigue === 1 ? "😮‍💨 Lelah" : "😊 Segar"}</span>
        </div>
      </div>
    `
    )
    .join("");
}
