// ============================================================================
// FILE: js_frontend/page_login.js
// LOGIKA KHUSUS HALAMAN LOGIN (pages/halaman_login.html)
// ============================================================================
// Tugas file ini:
// 1. Membaca nama yang diketik pengguna pada kolom #input-nama.
// 2. Mengecek apakah nama masih kosong (menampilkan pesan error jika kosong).
// 3. Mengirim nama ke Backend Python (POST /api/login) lalu membuka Dashboard.
// ============================================================================

import { panggilPythonAPI } from "./helper_api.js";

export function inisialisasiHalamanLogin({ onLoginBerhasil }) {
  const inputNama = document.getElementById("input-nama");
  const loginError = document.getElementById("login-error");
  const btnMasuk = document.getElementById("btn-masuk");

  async function prosesLogin() {
    const nama = inputNama.value.trim();
    if (!nama) {
      loginError.classList.remove("hidden");
      inputNama.focus();
      return;
    }

    loginError.classList.add("hidden");
    const res = await panggilPythonAPI("/api/login", "POST", { nama });
    onLoginBerhasil(res);
  }

  btnMasuk.addEventListener("click", prosesLogin);
  inputNama.addEventListener("keydown", (e) => {
    if (e.key === "Enter") prosesLogin();
  });
}

export function kosongkanInputLogin() {
  const inputNama = document.getElementById("input-nama");
  if (inputNama) inputNama.value = "";
}
