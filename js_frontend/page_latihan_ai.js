// ============================================================================
// FILE: js_frontend/page_latihan_ai.js
// LOGIKA KHUSUS HALAMAN LATIHAN KAMERA 4 AI (pages/halaman_latihan_ai.html)
// ============================================================================
// Tugas file ini:
// 1. Menyalakan kamera HP/Laptop & membaca titik sendi/wajah dengan MediaPipe.
// 2. Menggambar garis kerangka tubuh (skeleton) di atas video kamera.
// 3. Mengirim koordinat ke Backend Python (POST /api/analisis-kamera) agar
//    AI #1 (Repetisi), AI #2 (ML PictoBlox), & AI #4 (Wajah) menghitungnya.
// 4. Menangkap mikrofon untuk AI #3 Perintah Suara (POST /api/perintah-suara).
// 5. Menyimpan hasil sesi latihan ke Backend Python (POST /api/simpan-sesi).
// ============================================================================

import { panggilPythonAPI, tampilkanToast, bicaraSuara } from "./helper_api.js";

const MEDIAPIPE_BUNDLE_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";
const MEDIAPIPE_WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const POSE_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

const GARIS_TULANG = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28]
];

const LABEL_GERAKAN = {
  SQUAT: "SQUAT",
  JUMPING_JACK: "JUMPING JACK",
  PUSH_UP: "PUSH-UP"
};

// Status internal kamera & sesi latihan
let poseSensor = null;
let sedangMemuatSensor = false;
let cameraStream = null;
let kameraAktif = false;
let arahKamera = "user";
let rafId = null;
let waktuVideoTerakhir = -1;
let sedangKirimKePython = false;
let waktuKirimPythonTerakhir = 0;
let waktuKirimWajahTerakhir = 0;
let posturValidTerakhir = true;
let kotakWajahTerakhir = null;

// Kanvas tersembunyi untuk mengambil snapshot wajah (240x180 JPEG) ke OpenCV CNN Python
const canvasWajah = document.createElement("canvas");
canvasWajah.width = 240;
canvasWajah.height = 180;
const ctxWajah = canvasWajah.getContext("2d");

let modeLatihan = "SQUAT";
let faseGerak = "UP";
let waktuRepTerakhir = 0;
let waktuTegurTerakhir = 0;

let sesiSquat = 0;
let sesiJJ = 0;
let sesiPushup = 0;
let frameBenar = 0;
let totalFrame = 0;
let statusLelah = 0;

let sedangDengarSuara = false;
let recognizerAktif = null;

// Referensi fungsi & elemen milik halaman Latihan AI
let el = {};
let ambilProfilFn = () => ({ ttsEnabled: true });
let onSesiTersimpanFn = () => {};

function ucapkan(teks, potongAntrean = false) {
  const profil = ambilProfilFn();
  bicaraSuara(teks, potongAntrean, profil.ttsEnabled, sedangDengarSuara);
}

export function perbaruiIkonSuara(ttsEnabled) {
  if (el.ttsIconLabel) {
    el.ttsIconLabel.textContent = ttsEnabled ? "🔊" : "🔇";
  }
}

export function matikanKameraJikaAktif() {
  if (kameraAktif) matikanKamera();
}

export function inisialisasiHalamanLatihan({ getProfil, onSesiTersimpan, onUbahSuara }) {
  ambilProfilFn = getProfil;
  onSesiTersimpanFn = onSesiTersimpan;

  // Ambil semua elemen HTML khusus halaman Latihan AI
  el = {
    aiVideo: document.getElementById("ai-video"),
    aiCanvas: document.getElementById("ai-canvas"),
    hudPosturePill: document.getElementById("hud-posture-pill"),
    hudPostureText: document.getElementById("hud-posture-text"),
    btnFlipCam: document.getElementById("btn-flip-cam"),
    btnToggleTts: document.getElementById("btn-toggle-tts"),
    ttsIconLabel: document.getElementById("tts-icon-label"),
    camCurrentReps: document.getElementById("cam-current-reps"),
    camCurrentExLabel: document.getElementById("cam-current-ex-label"),
    hudAngleText: document.getElementById("hud-angle-text"),
    hudFaceText: document.getElementById("hud-face-text"),
    camOverlay: document.getElementById("cam-overlay"),
    camSpinner: document.getElementById("cam-spinner"),
    camOverlayIcon: document.getElementById("cam-overlay-icon"),
    camOverlayTitle: document.getElementById("cam-overlay-title"),
    camOverlayDesc: document.getElementById("cam-overlay-desc"),
    btnStartCam: document.getElementById("btn-start-cam"),
    voiceBanner: document.getElementById("voice-banner"),
    voiceBannerText: document.getElementById("voice-banner-text"),
    sessSquat: document.getElementById("sess-squat"),
    sessJJ: document.getElementById("sess-jj"),
    sessPushup: document.getElementById("sess-pushup"),
    btnVoiceCmd: document.getElementById("btn-voice-cmd"),
    btnFinishWorkout: document.getElementById("btn-finish-workout")
  };

  // Pasang event tombol pilihan gerakan (Squat / Jumping Jack / Push-Up)
  document.querySelectorAll(".ex-chip").forEach((chip) => {
    chip.addEventListener("click", () => pilihModeLatihan(chip.dataset.exercise, true));
  });

  // Tombol kamera, balik kamera, suara pelatih, perintah suara, & selesai
  el.btnStartCam.addEventListener("click", nyalakanKamera);
  el.btnFlipCam.addEventListener("click", () => {
    arahKamera = arahKamera === "user" ? "environment" : "user";
    if (kameraAktif) nyalakanKamera();
  });

  el.btnToggleTts.addEventListener("click", async () => {
    const statusBaru = !ambilProfilFn().ttsEnabled;
    perbaruiIkonSuara(statusBaru);
    await onUbahSuara(statusBaru);
  });

  el.btnVoiceCmd.addEventListener("click", jalankanPerintahSuara);
  el.btnFinishWorkout.addEventListener("click", selesaiDanSimpanKePython);

  // Pintasan keyboard untuk memudahkan demo presentasi di laptop
  window.addEventListener("keydown", (e) => {
    const tabWorkout = document.getElementById("tab-workout");
    if (!tabWorkout || !tabWorkout.classList.contains("active")) return;
    if (e.target && e.target.tagName === "INPUT") return;

    if (e.code === "Space") {
      e.preventDefault();
      jalankanPerintahSuara();
    } else if (e.key === "1") pilihModeLatihan("SQUAT", true);
    else if (e.key === "2") pilihModeLatihan("JUMPING_JACK", true);
    else if (e.key === "3") pilihModeLatihan("PUSH_UP", true);
    else if (e.key === "0") selesaiDanSimpanKePython();
  });

  perbaruiAngkaSesi();
}

// ----------------------------------------------------------------------------
// 1. PERSIAPAN & PENGENDALI KAMERA MEDIAPIPE
// ----------------------------------------------------------------------------
async function siapkanSensorKamera() {
  if (poseSensor) return true;
  if (sedangMemuatSensor) return false;

  sedangMemuatSensor = true;
  el.camSpinner.classList.remove("hidden");
  el.camOverlayIcon.classList.add("hidden");
  el.btnStartCam.classList.add("hidden");
  el.camOverlayTitle.textContent = "Menghubungkan Kamera ke Python AI...";
  el.camOverlayDesc.textContent = "Menyiapkan sensor sendi tubuh & CNN Ekspresi Wajah OpenCV...";

  try {
    const visionModule = await import(MEDIAPIPE_BUNDLE_URL);
    const { FilesetResolver, PoseLandmarker } = visionModule;
    const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);

    const buatPose = (delegate) =>
      PoseLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: POSE_MODEL_URL, delegate },
        runningMode: "VIDEO",
        numPoses: 1
      });

    try {
      poseSensor = await buatPose("GPU");
    } catch (_) {
      poseSensor = await buatPose("CPU");
    }
    return true;
  } catch (_) {
    el.camSpinner.classList.add("hidden");
    el.camOverlayIcon.classList.remove("hidden");
    el.btnStartCam.classList.remove("hidden");
    el.camOverlayTitle.textContent = "Gagal Memuat Sensor Kamera";
    el.camOverlayDesc.textContent = "Pastikan perangkat terhubung ke internet saat pertama kali menyalakan kamera.";
    return false;
  } finally {
    sedangMemuatSensor = false;
  }
}

async function nyalakanKamera() {
  if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    el.camOverlay.classList.remove("hidden");
    el.camSpinner.classList.add("hidden");
    el.camOverlayIcon.classList.remove("hidden");
    el.camOverlayTitle.textContent = "Gunakan Link HTTPS di HP";
    el.camOverlayDesc.textContent =
      "Browser HP membutuhkan link HTTPS (yang tampil di jendela server Python) agar kamera diizinkan menyala.";
    return;
  }

  const siap = await siapkanSensorKamera();
  if (!siap) return;

  hentikanStream();

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: arahKamera }, width: { ideal: 640 }, height: { ideal: 480 } }
    });

    const mirror = arahKamera === "user";
    el.aiVideo.classList.toggle("mirrored", mirror);
    el.aiCanvas.classList.toggle("mirrored", mirror);

    el.aiVideo.srcObject = cameraStream;
    await el.aiVideo.play();

    kameraAktif = true;
    waktuVideoTerakhir = -1;
    el.camOverlay.classList.add("hidden");

    ucapkan(`Kamera aktif. Mode ${LABEL_GERAKAN[modeLatihan]}.`, true);
    rafId = requestAnimationFrame(loopFrameKamera);
  } catch (_) {
    el.camSpinner.classList.add("hidden");
    el.camOverlayIcon.classList.remove("hidden");
    el.btnStartCam.classList.remove("hidden");
    el.camOverlayTitle.textContent = "Izin Kamera Ditolak";
    el.camOverlayDesc.textContent = "Izinkan akses kamera pada browser untuk memulai latihan.";
  }
}

function hentikanStream() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (cameraStream) {
    cameraStream.getTracks().forEach((t) => t.stop());
    cameraStream = null;
  }
  if (el.aiVideo) el.aiVideo.srcObject = null;
}

function matikanKamera() {
  kameraAktif = false;
  hentikanStream();
  el.camOverlay.classList.remove("hidden");
  el.camSpinner.classList.add("hidden");
  el.camOverlayIcon.classList.remove("hidden");
  el.btnStartCam.classList.remove("hidden");
  el.camOverlayTitle.textContent = "Kamera AI Siap";
  el.camOverlayDesc.textContent =
    "Menjalankan 4 AI via Backend Python: Deteksi Sendi, Model ML PictoBlox, Kontrol Suara, & Ekspresi Wajah.";
}

// ----------------------------------------------------------------------------
// 2. MENGGAMBAR KERANGKA TUBUH & MENGIRIM DATA KE BACKEND PYTHON
// ----------------------------------------------------------------------------
function gambarKerangka(ctx, w, h, lms, posturValid, kotakWajah) {
  ctx.clearRect(0, 0, w, h);

  // Gambar kotak deteksi wajah dari OpenCV Haar Cascade (AI #4)
  if (kotakWajah) {
    ctx.save();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#38BDF8";
    ctx.strokeRect(kotakWajah.x * w, kotakWajah.y * h, kotakWajah.w * w, kotakWajah.h * h);
    ctx.restore();
  }

  if (!lms || !lms.length) return;

  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.strokeStyle = posturValid ? "#4ADE80" : "#FBBF24";

  for (const [aIdx, bIdx] of GARIS_TULANG) {
    const a = lms[aIdx], b = lms[bIdx];
    if ((a?.visibility ?? 1) >= 0.32 && (b?.visibility ?? 1) >= 0.32) {
      ctx.beginPath();
      ctx.moveTo(a.x * w, a.y * h);
      ctx.lineTo(b.x * w, b.y * h);
      ctx.stroke();
    }
  }

  for (let i = 11; i <= 28; i++) {
    const p = lms[i];
    if ((p?.visibility ?? 1) >= 0.32) {
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#15803D";
      ctx.stroke();
    }
  }
}

function ambilSnapshotWajah(video) {
  try {
    ctxWajah.drawImage(video, 0, 0, canvasWajah.width, canvasWajah.height);
    return canvasWajah.toDataURL("image/jpeg", 0.72);
  } catch (_) {
    return null;
  }
}

function loopFrameKamera() {
  if (!kameraAktif) return;

  const video = el.aiVideo;
  if (video.readyState >= 2 && video.currentTime !== waktuVideoTerakhir) {
    waktuVideoTerakhir = video.currentTime;
    const sekarangMs = performance.now();

    if (el.aiCanvas.width !== video.videoWidth || el.aiCanvas.height !== video.videoHeight) {
      el.aiCanvas.width = video.videoWidth || 640;
      el.aiCanvas.height = video.videoHeight || 480;
    }
    const ctx = el.aiCanvas.getContext("2d");

    const poseRes = poseSensor.detectForVideo(video, sekarangMs);
    const lms = poseRes?.landmarks?.[0] || null;

    gambarKerangka(ctx, el.aiCanvas.width, el.aiCanvas.height, lms, posturValidTerakhir, kotakWajahTerakhir);

    if (!lms) {
      el.hudPosturePill.className = "hud-pill hud-dark";
      el.hudPostureText.textContent = "Arahkan Kamera ke Tubuh";
    }

    // Kirim frame ke Backend Python (~15x/detik untuk pose, & snapshot wajah setiap ~280ms untuk OpenCV CNN)
    const perluKirimWajah = sekarangMs - waktuKirimWajahTerakhir >= 280;
    if (!sedangKirimKePython && ((lms && sekarangMs - waktuKirimPythonTerakhir >= 65) || perluKirimWajah)) {
      waktuKirimPythonTerakhir = sekarangMs;

      let frameWajah = null;
      if (perluKirimWajah) {
        waktuKirimWajahTerakhir = sekarangMs;
        frameWajah = ambilSnapshotWajah(video);
      }

      const ringkasSendi = lms
        ? lms.map((p) => ({
            x: Number(p.x.toFixed(4)),
            y: Number(p.y.toFixed(4)),
            visibility: Number((p.visibility ?? 1).toFixed(2))
          }))
        : null;

      kirimFrameKeBackendPython(ringkasSendi, frameWajah, sekarangMs);
    }
  }

  rafId = requestAnimationFrame(loopFrameKamera);
}

async function kirimFrameKeBackendPython(ringkasSendi, frameWajah, sekarangMs) {
  sedangKirimKePython = true;
  try {
    const hasil = await panggilPythonAPI("/api/analisis-kamera", "POST", {
      sendi: ringkasSendi,
      frame_wajah: frameWajah,
      mode_latihan: modeLatihan,
      fase_gerak: faseGerak,
      kamera_mirror: arahKamera === "user"
    });

    // Hasil AI #2 & AI #1 (hanya perbarui jika tubuh terlihat)
    if (ringkasSendi) {
      const postur = hasil.postur;
      posturValidTerakhir = postur.valid;
      el.hudPosturePill.className = `hud-pill ${postur.valid ? "hud-ok" : "hud-warn"}`;
      el.hudPostureText.textContent = postur.label_hud;

      if (postur.hitung_frame) {
        totalFrame++;
        if (postur.valid) frameBenar++;
      }

      if (!postur.valid && postur.suara_peringatan && sekarangMs - waktuTegurTerakhir > 5000) {
        waktuTegurTerakhir = sekarangMs;
        ucapkan(postur.suara_peringatan, false);
      }

      const rep = hasil.repetisi;
      el.hudAngleText.textContent = rep.teks_sudut;

      if (rep.tambah_rep && sekarangMs - waktuRepTerakhir > 420) {
        waktuRepTerakhir = sekarangMs;
        faseGerak = rep.fase_baru;
        let angka = 0;
        if (modeLatihan === "SQUAT") angka = ++sesiSquat;
        else if (modeLatihan === "JUMPING_JACK") angka = ++sesiJJ;
        else if (modeLatihan === "PUSH_UP") angka = ++sesiPushup;

        perbaruiAngkaSesi();
        ucapkan(angka, true);
      } else if (!rep.tambah_rep) {
        faseGerak = rep.fase_baru;
      }
    }

    // Hasil AI #4 (OpenCV Haar Cascade + CNN 7 Ekspresi Wajah)
    if (hasil.wajah) {
      statusLelah = hasil.wajah.status_lelah;
      kotakWajahTerakhir = hasil.wajah.kotak_wajah || null;
      el.hudFaceText.textContent = hasil.wajah.label_hud;
    }
  } catch (_) {
    // Abaikan gangguan sesaat
  } finally {
    sedangKirimKePython = false;
  }
}

// ----------------------------------------------------------------------------
// 3. KONTROL SUARA (AI #3) & SIMPAN SESI KE PYTHON
// ----------------------------------------------------------------------------
function jalankanPerintahSuara() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    tampilkanToast("⚠️ Gunakan browser Chrome/Edge untuk fitur Perintah Suara.");
    return;
  }

  if (sedangDengarSuara && recognizerAktif) {
    try { recognizerAktif.stop(); } catch (_) {}
    return;
  }

  if ("speechSynthesis" in window) {
    try { window.speechSynthesis.cancel(); } catch (_) {}
  }

  sedangDengarSuara = true;
  el.voiceBanner.classList.remove("hidden");
  el.voiceBannerText.textContent =
    '🎤 Mendengarkan... Ucapkan "Squat", "Jumping Jack", "Push Up", atau "Selesai"';

  const rec = new SpeechRec();
  recognizerAktif = rec;
  rec.lang = "id-ID";
  rec.continuous = false;
  rec.interimResults = true;

  let teksFinal = "";
  let teksTerbaca = "";
  let selesai = false;

  const timer = setTimeout(() => {
    try { rec.stop(); } catch (_) {}
  }, 4000);

  rec.onresult = (e) => {
    let sementara = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) teksFinal += t + " ";
      else sementara += t;
    }
    teksTerbaca = (teksFinal + sementara).trim();
    if (teksTerbaca) el.voiceBannerText.textContent = `🎤 Terdengar: "${teksTerbaca}"`;
  };

  const prosesKePython = async (kalimat) => {
    sedangDengarSuara = false;
    recognizerAktif = null;
    el.voiceBanner.classList.add("hidden");
    if (!kalimat) return;

    try {
      const hasil = await panggilPythonAPI("/api/perintah-suara", "POST", { teks: kalimat });
      if (hasil.aksi === "SQUAT" || hasil.aksi === "JUMPING_JACK" || hasil.aksi === "PUSH_UP") {
        pilihModeLatihan(hasil.aksi, true);
      } else if (hasil.aksi === "BALIK_KAMERA") {
        arahKamera = arahKamera === "user" ? "environment" : "user";
        if (kameraAktif) nyalakanKamera();
      } else if (hasil.aksi === "SELESAI") {
        selesaiDanSimpanKePython();
      } else if (hasil.aksi === "TIDAK_DIKENALI") {
        tampilkanToast(`🎙️ ${hasil.pesan}`);
      }
    } catch (_) {}
  };

  rec.onerror = () => {
    clearTimeout(timer);
    if (!selesai) { selesai = true; prosesKePython(""); }
  };
  rec.onend = () => {
    clearTimeout(timer);
    if (!selesai) { selesai = true; prosesKePython(teksFinal.trim() || teksTerbaca); }
  };

  try { rec.start(); } catch (_) { clearTimeout(timer); prosesKePython(""); }
}

function pilihModeLatihan(mode, beriSuara = true) {
  if (!LABEL_GERAKAN[mode]) return;
  modeLatihan = mode;
  faseGerak = mode === "JUMPING_JACK" ? "DOWN" : "UP";

  document.querySelectorAll(".ex-chip").forEach((b) => {
    b.classList.toggle("active", b.dataset.exercise === mode);
  });
  perbaruiAngkaSesi();
  if (beriSuara) ucapkan(`Mulai ${LABEL_GERAKAN[mode]}`, true);
}

function perbaruiAngkaSesi() {
  el.sessSquat.textContent = sesiSquat;
  el.sessJJ.textContent = sesiJJ;
  el.sessPushup.textContent = sesiPushup;

  const aktif =
    modeLatihan === "SQUAT" ? sesiSquat : modeLatihan === "JUMPING_JACK" ? sesiJJ : sesiPushup;
  el.camCurrentReps.textContent = aktif;
  el.camCurrentExLabel.textContent = LABEL_GERAKAN[modeLatihan];
}

async function selesaiDanSimpanKePython() {
  const totalRep = sesiSquat + sesiJJ + sesiPushup;
  if (totalRep === 0) {
    tampilkanToast("Lakukan minimal 1 repetisi sebelum menyimpan sesi!");
    return;
  }

  const akurasi = totalFrame < 5 ? 100 : Math.round((frameBenar / totalFrame) * 100);

  try {
    const res = await panggilPythonAPI("/api/simpan-sesi", "POST", {
      squat: sesiSquat,
      jj: sesiJJ,
      pushup: sesiPushup,
      akurasi,
      fatigue: statusLelah,
      source: "Kamera AI"
    });

    if (statusLelah === 1) {
      ucapkan(
        `Latihan selesai! Kamu mendapat ${res.poinDidapat} poin. Wajah terlihat lelah, istirahatlah dua menit.`,
        true
      );
    } else {
      ucapkan(
        `Latihan selesai! Kondisi segar, kamu mendapat ${res.poinDidapat} poin termasuk bonus stamina.`,
        true
      );
    }

    sesiSquat = 0;
    sesiJJ = 0;
    sesiPushup = 0;
    frameBenar = 0;
    totalFrame = 0;
    perbaruiAngkaSesi();

    matikanKamera();
    onSesiTersimpanFn(res);
  } catch (_) {
    tampilkanToast("⚠️ Gagal menyimpan sesi ke server Python.");
  }
}
