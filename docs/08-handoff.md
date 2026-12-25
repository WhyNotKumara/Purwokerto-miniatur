---
tags:
  - proyek
  - purwokertosim
  - handoff
diperbarui: 2026-12-25
---

# HANDOFF PurwokertoSim

File ini status bergerak proyek [[00-purwokertosim]]. AI mana pun yang melanjutkan proyek ini, agy, Codex, atau Cuking, wajib membaca file ini dan seluruh folder purwokertosim di Obsidian sebelum bekerja, lalu memperbarui file ini setiap selesai satu tahap sebelum berhenti. Konteks tetapnya ada di file 00 sampai 07, perintah install dan fondasinya di [[09-perintah-install-dan-fondasi]], file ini hanya status terakhirnya.

## Tujuan proyek

Simulasi kota miniatur seperti JakSim, versi Purwokerto. Cakupan awal enam wilayah: Purwokerto Utara, Purwokerto Barat, Purwokerto Selatan, Purwokerto Timur, Dukuhwaluh, Baturraden. Wilayah lain menyusul ongoing setelah enam itu jalan.

Versi awal ini versi 0.1, diputuskan Paduka Raja 25 Desember 2026. Update berikutnya menambah kecamatan satu per satu, tiap penambahan wilayah menaikkan versi dan dicatat di file ini. Gunung Slamet wajib ada sejak versi 0.1 sebagai latar utara dari data elevasi Copernicus, detail kawah dan jalur pendakian menyusul.

## Sudah selesai

1. Repo JakSim dan postingan Threads-nya dibaca baca-saja 25 Desember 2026, tanpa login, download, clone, atau install. Hasilnya di [[01-jaksim-referensi]].
2. Gaya visual ditetapkan diorama arsitektur miniatur, [[02-gaya-diorama-miniatur]].
3. Cara bangunan dibentuk dari kode dan data OSM dipahami, [[03-gambar-dan-kode-bangunan]].
4. Tools dan struktur file JakSim dicatat, [[04-tools-dan-teknologi]].
5. Rules AGENTS.md JakSim sembilan bagian dicatat persis, [[05-rules-agents-md]], dipakai sebagai fondasi rules proyek ini.
6. Wilayah, landmark, transportasi, tantangan elevasi Baturraden dicatat, [[06-wilayah-purwokerto-dukuhwaluh-baturraden]].
7. Cakupan enam wilayah diputuskan Paduka Raja 25 Desember 2026, [[07-keputusan-terbuka]].
8. Folder catatan Obsidian purwokertosim isi 8 file dibuat dan sudah diimpor Paduka Raja ke vault-nya, graph view terverifikasi dari screenshot-nya 25 Desember 2026.
9. Rekomendasi alat kerja: utama di agy karena vault dan folder laptop sudah di sana, Codex CLI sebagai agent kedua. Cara install Codex CLI Windows sudah diberikan, status pemasangannya belum terkonfirmasi.
10. File perintah lengkap dibuat 25 Desember 2026, [[09-perintah-install-dan-fondasi]]: prompt cek dulu, prompt fondasi, unduh OSM dan elevasi gratis, npm, install Codex CLI.
11. AGENTS.md siap pakai versi Purwokerto dibuat 25 Desember 2026 dari rules JakSim, konteks enam wilayah, landmark dan transportasi lokal, tinggal taruh di root folder proyek.
12. Fondasi PurwokertoSim versi 0.1 selesai di `D:\PurwokertoMiniatur` (25 Desember 2026):
    - Referensi JakSim (MIT) di-clone ke `_reference/JakSim`; `AGENTS.md` dipasang di root dan catatan `00`–`09` disalin ke `docs/`.
    - Batas resmi enam wilayah dari HDX/BPS/Kemendagri (`cod-ab-idn`, CC BY-IGO); data mentah OSM enam wilayah (`187.948` elemen / `112,11 MB`) + titik Gunung Slamet (`node/5963919037`, `3.428 mdpl`) dan GeoTIFF resmi **EU Copernicus DEM GLO-30** (`35,64 MB`) utuh tanpa diubah dengan SHA-256 di `data/raw/manifest.json`.
13. Kawasan percontohan **Alun-alun Purwokerto dan sekitarnya** bergaya diorama miniatur JakSim selesai & terverifikasi (25 Desember 2026):
    - Catatan: `docs/referensi-jaksim.png` tidak ditemukan di disk; acuan visual menggunakan screenshot resmi di `_reference/JakSim/docs/screenshots/` (`monas-istiqlal-katedral.jpg`, `bundaran-hi-thamrin-cbd.jpg`, `jakarta-diorama-overview.jpg`).
    - 5 dokumen riset Tier A dibuat di `docs/research/` dengan sumber OSM lokal + web publik dan bagian tak terverifikasi ditandai `UNKNOWN`: `alun-alun-purwokerto.md`, `menara-teratai.md`, `stasiun-purwokerto.md`, `rita-supermall.md`, `gor-satria.md`.
    - Dataset deduplikasi `public/data/pilot-alun-alun.json` (`1,88 MB`, `9.772` bangunan, `896` jalan, `40` rel, `10` sungai, `110` poligon taman/lahan, `9/9` tapak bespoke dipisahkan agar nol duplikasi; `data/raw/` tidak tersentuh).
    - Kit prosedural `src/world/building-kit.js`: tekstur `CanvasTexture` genteng terakota (3 variasi), fasad residensial/komersial/sipil/industri berjendela dengan UV metrik di seluruh sisi termasuk belakang, atap limas/pelana dan atap datar berbox utilitas.
    - `src/world/pilot-streetscape.js`: trotoar, aspal bermarka putus-putus, zebra cross 4 sisi Alun-alun, rel ballast Stasiun Purwokerto, `2.250` pohon tropis berbatang & berkanopi multi-lobe (menghindari tapak bangunan), dan `52` kendaraan animasi (Bus Trans Banyumas biru, angkot, mobil pribadi, kereta KAI).
    - `src/world/landmarks/alun-alun-landmarks.js`: Alun-alun Purwokerto (air mancur, beringin kembar berpagar), Pendopo Si Panji & Kantor Bupati (atap Joglo bersusun), Masjid Agung Baitussalam (kubah hijau + 4 kubah sudut + menara), Rita SuperMall & Swiss-Belhotel (podium 4 lantai kaca biru menjorok + menara terintegrasi), Menara Pandang Teratai (`114 m`, dek kaca, mahkota teratai), Stasiun Purwokerto (Bangunan Utama, Hall Timur kaca, Skybridge, Pintu Barat), dan GOR Satria.
    - Lighting & HUD bergaya JakSim: matahari `PCFSoftShadowMap` `2048×2048`, slider jam (default `07:45 PAGI`), `LIVE`, cuaca `Cerah/Berawan/Hujan`, toggle `Persp/Ortho`, default **Mode Ilustrasi** / **Realism**, blur tilt-shift optik tepi atas/bawah (`backdrop-filter`), siluet utara **Gunung Slamet** tetap terlihat jelas.
    - Verifikasi Chrome WebGL2 lulus (`0` page error, `0` console error, 4 screenshot pilot terinspeksi visual) dan `npm run check` lulus (7/7 test, audit invarian & geometri OK, build lulus).

## Sedang dikerjakan

Kawasan percontohan Alun-alun Purwokerto v0.1 selesai & terverifikasi. Siap lanjut ke perluasan Dukuhwaluh & kampus UMP atau penyempurnaan detail `UNKNOWN` dari foto Street View langsung.

## Belum dikerjakan

1. Perluasan detail Dukuhwaluh dan kampus UMP (dengan riset 3 tahap terlebih dulu).
2. Penyempurnaan Baturraden dengan elevasi, hutan pinus detail, dan lokawisata.
3. Penyempurnaan detail `UNKNOWN` Tier A (tampak belakang, MEP atap, signage 3D huruf timbul resmi KAI/Rita/UMP/Unsoed) berbasis foto Street View langsung.
4. Nama proyek final, sementara PurwokertoSim (folder kerja `D:\PurwokertoMiniatur`).

## Keputusan yang sudah diambil

- Cakupan awal enam wilayah di atas, sisanya ongoing.
- Gaya diorama miniatur, dua mode Realism dan Ilustrasi mengikuti JakSim (default `ilustrasi`).
- Bangunan dari kode dan tapak OSM, foto hanya referensi riset, landmark handcrafted dari kode, logo jadi signage 3D.
- Rules AGENTS.md JakSim dipakai persis, konteks Jakarta diganti Purwokerto.
- Tools mengikuti JakSim: Three.js, Vite, data OSM, elevasi Copernicus, deploy Vercel.
- Kerja utama di agy, Codex CLI agent kedua, pindah AI lewat file HANDOFF ini.
- Yang tidak disalin dari JakSim: zonasi RDTR DKI, logo brand Jakarta, TransJakarta, KRL, MRT. Penggantinya Trans Banyumas, angkot, kereta Stasiun Purwokerto.
- 25 Desember 2026: Perintah eksplisit Paduka Raja memulai fondasi di `D:\PurwokertoMiniatur`.
- 25 Desember 2026: Batas kecamatan/desa enam wilayah memakai HDX/BPS/Kemendagri (`cod-ab-idn`, CC BY-IGO); elevasi memakai GeoTIFF resmi **EU Copernicus DEM GLO-30 (30 m)** dari AWS Open Data.
- 25 Desember 2026: Acuan visual pilot Alun-alun memakai `_reference/JakSim/docs/screenshots/` karena `docs/referensi-jaksim.png` belum ada di disk.

## Langkah berikutnya yang persis

1. Lakukan riset bukti 3 tahap untuk **Kampus UMP Dukuhwaluh** (`docs/research/ump-dukuhwaluh.md`) dan periksa kepemilikan zona dengan `node scripts/inspect-zone.mjs --district dukuhwaluh`.
2. Jika foto Street View langsung tersedia untuk Alun-alun, Pendopo Si Panji, Masjid Agung Baitussalam, Rita SuperMall, Menara Teratai, Stasiun Purwokerto, atau GOR Satria, sempurnakan bagian yang saat ini ditandai `UNKNOWN` di `docs/research/*.md`.
3. Perluas kit prosedural bangunan/jalan/pohon/kendaraan ke kawasan **Dukuhwaluh & UMP**, lalu lanjut ke **Baturraden** (tanpa menduplikasi modul yang sudah ada).

## Aturan memperbarui file ini

1. Setiap agent selesai satu tahap, pindahkan tahap itu ke Sudah selesai, tulis tahap berikutnya di Langkah berikutnya yang persis, dan ubah tanggal diperbarui di frontmatter.
2. Kalau berhenti di tengah tahap, tulis di Sedang dikerjakan: file apa yang disentuh, sudah sampai mana, apa yang belum terverifikasi, perintah terakhir yang dijalankan beserta hasilnya.
3. Keputusan baru dari Paduka Raja masuk ke Keputusan yang sudah diambil, jangan hanya disimpan di ingatan agent.
4. Jangan menghapus riwayat tahap selesai, tambahkan saja.
