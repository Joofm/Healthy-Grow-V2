// ============================================================================
// FILE: js_frontend/page_dashboard.js
// LOGIKA KHUSUS HALAMAN DASHBOARD (pages/halaman_dashboard.html)
// ============================================================================
// Tugas file ini:
// 1. Menampilkan kartu Peringkat Kebugaran (Beginner -> Active -> Fit -> Athlete).
// 2. Mengisi progress bar 3 Atribut Tubuh: Vitality (Squat), Agility (Jumping Jack),
//    dan Strength (Push-Up).
// 3. Memperbarui progres Target Harian (5 repetisi per gerakan) & Tangga Peringkat.
// ============================================================================

function updateKartuTarget(reps, targetHarianRep, idCard, idIcon, idLabel, idBar) {
  const cardEl = document.getElementById(idCard);
  const iconEl = document.getElementById(idIcon);
  const labelEl = document.getElementById(idLabel);
  const barEl = document.getElementById(idBar);

  const sudahTercapai = reps >= targetHarianRep;
  cardEl.classList.toggle("completed", sudahTercapai);
  iconEl.textContent = sudahTercapai ? "✅" : "⏳";
  labelEl.textContent = sudahTercapai
    ? `${reps} / ${targetHarianRep} (Selesai!)`
    : `${reps} / ${targetHarianRep} Rep`;
  barEl.style.width = `${Math.min(100, Math.round((reps / targetHarianRep) * 100))}%`;
}

export function renderHalamanDashboard(profil, rank, targetHarianRep = 5) {
  // 1. Update Kartu Peringkat Kebugaran & Total Poin
  document.getElementById("rank-emoji").textContent = rank.emoji;
  document.getElementById("label-rank").textContent = rank.name;
  document.getElementById("rank-desc").textContent = rank.desc;
  document.getElementById("label-poin").textContent = profil.totalPoin;

  const rankNextInfo = document.getElementById("rank-next-info");
  const rankProgressBar = document.getElementById("rank-progress-bar");

  if (rank.nextMin === null) {
    rankNextInfo.textContent = "MAX RANK TERCAPAI 🏆";
    rankProgressBar.style.width = "100%";
  } else {
    const selisih = rank.nextMin - rank.min;
    const progres = Math.max(0, profil.totalPoin - rank.min);
    const persen = Math.min(100, Math.round((progres / selisih) * 100));
    rankNextInfo.textContent = `${profil.totalPoin} / ${rank.nextMin} Poin ke ${rank.nextName}`;
    rankProgressBar.style.width = `${persen}%`;
  }

  // Tandai posisi peringkat aktif di Tangga Peringkat (bagian bawah Dashboard)
  document.querySelectorAll(".ladder-step").forEach((baris) => {
    baris.classList.toggle("current", baris.dataset.tier === rank.key);
  });

  // 2. Update 3 Atribut Tubuh (Vitality, Agility, Strength)
  document.getElementById("label-squat").textContent = `${profil.totalSquat} Rep`;
  document.getElementById("label-jj").textContent = `${profil.totalJJ} Rep`;
  document.getElementById("label-pushup").textContent = `${profil.totalPushup} Rep`;

  document.getElementById("bar-squat").style.width = `${Math.min(100, (profil.totalSquat / 20) * 100)}%`;
  document.getElementById("bar-jj").style.width = `${Math.min(100, (profil.totalJJ / 20) * 100)}%`;
  document.getElementById("bar-pushup").style.width = `${Math.min(100, (profil.totalPushup / 20) * 100)}%`;

  // 3. Update Daftar Target Harian (5 Repetisi per Gerakan)
  updateKartuTarget(
    profil.totalSquat, targetHarianRep,
    "card-target-squat", "icon-target-squat", "label-target-squat", "bar-target-squat"
  );
  updateKartuTarget(
    profil.totalJJ, targetHarianRep,
    "card-target-jj", "icon-target-jj", "label-target-jj", "bar-target-jj"
  );
  updateKartuTarget(
    profil.totalPushup, targetHarianRep,
    "card-target-pushup", "icon-target-pushup", "label-target-pushup", "bar-target-pushup"
  );

  // Ringkasan total target harian yang sudah selesai
  const selesaiCount =
    (profil.totalSquat >= targetHarianRep ? 1 : 0) +
    (profil.totalJJ >= targetHarianRep ? 1 : 0) +
    (profil.totalPushup >= targetHarianRep ? 1 : 0);

  document.getElementById("target-headline").textContent = `${selesaiCount} dari 3 Target Selesai`;

  const totalCapai =
    Math.min(targetHarianRep, profil.totalSquat) +
    Math.min(targetHarianRep, profil.totalJJ) +
    Math.min(targetHarianRep, profil.totalPushup);
  document.getElementById("bar-target-overall").style.width = `${Math.round((totalCapai / (targetHarianRep * 3)) * 100)}%`;

  const infoTarget = document.getElementById("label-info-target");
  const medaliTarget = document.getElementById("target-medal");
  if (selesaiCount === 3) {
    infoTarget.textContent = "🎉 Luar biasa! Semua Daily Target hari ini telah selesai!";
    medaliTarget.textContent = "🏅";
  } else {
    infoTarget.textContent = `Selesaikan minimal ${targetHarianRep} repetisi per gerakan hari ini!`;
    medaliTarget.textContent = "🎯";
  }
}
