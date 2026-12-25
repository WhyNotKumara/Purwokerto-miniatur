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
    - Struktur proyek mengikuti pola JakSim (`src/`, `scripts/`, `tests/`, `public/data/`, `data/raw/`, `sites/`, `docs/research/`, `vite.config.js` di port `8098`, `vercel.json`, `LICENSE`, `README.md`, `CLAUDE.md`, `HANDOFF.md`) tanpa membawa RDTR DKI, logo Jakarta, TransJakarta, KRL, atau MRT.
    - Karena OSM hanya memetakan batas Kabupaten Banyumas (`rel/9686820`, `admin_level=5`), batas enam wilayah diambil utuh dari GeoJSON resmi HDX/BPS/Kemendagri (`cod-ab-idn`, lisensi CC BY-IGO) ke `data/raw/boundaries/` (Purwokerto Utara, Barat, Selatan, Timur, desa Dukuhwaluh di Kembaran, Baturraden).
    - Data mentah OSM enam wilayah (`187.948` elemen / `112,11 MB`) + titik Gunung Slamet (`node/5963919037`, `3.428 mdpl`) dan GeoTIFF resmi **EU Copernicus DEM GLO-30** (`35,64 MB`, puncak 30 m terukur `3.424,6 m`) disimpan utuh tanpa diubah dengan checksum SHA-256 di `data/raw/manifest.json`.
    - Hasil olahan engine di `public/data/`: `85.251` tapak bangunan OSM (`52.494` dirender ringan per distrik hingga `10.000`/wilayah untuk grafis terintegrasi), `6.473` jalan lokal, `230` jalan arteri spine, `95` segmen rel, `23` sungai, dan grid terrain `96x120` (`13,0–3.398,9 m`).
    - Verifikasi browser Chrome headless WebGL2 lulus (`0` page error, `0` console error, default **Mode Ilustrasi**, 6/6 wilayah + latar utara Gunung Slamet tampil benar pada 3 sudut screenshot).
    - Script `scripts/who-owns.mjs`, `scripts/inspect-zone.mjs`, `scripts/audit-invariants.mjs`, `scripts/audit-world-geometry.mjs`, dan test suite `tests/foundation.test.mjs` tersedia dan `npm run check` lulus (6/6 test, audit invarian & geometri OK, Vite build lulus).

## Sedang dikerjakan

Fondasi versi 0.1 selesai dan terverifikasi. Siap masuk tahap kawasan percontohan Alun-alun Purwokerto dan sekitarnya.

## Belum dikerjakan

1. Kawasan percontohan Alun-alun Purwokerto dan sekitarnya sampai jadi (termasuk riset foto 3 tahap & landmark Tier A seperti Menara Teratai, Stasiun Purwokerto, Rita SuperMall).
2. Perluasan Dukuhwaluh dan kampus UMP.
3. Baturraden dengan elevasi, hutan pinus detail, dan lokawisata.
4. Nama proyek final, sementara PurwokertoSim (folder kerja `D:\PurwokertoMiniatur`).

## Keputusan yang sudah diambil

- Cakupan awal enam wilayah di atas, sisanya ongoing.
- Gaya diorama miniatur, dua mode Realism dan Ilustrasi mengikuti JakSim (default `ilustrasi`).
- Bangunan dari kode dan tapak OSM, foto hanya referensi riset, landmark handcrafted dari kode, logo jadi signage 3D.
- Rules AGENTS.md JakSim dipakai persis, konteks Jakarta diganti Purwokerto.
- Tools mengikuti JakSim: Three.js, Vite, data OSM, elevasi Copernicus, deploy Vercel.
- Kerja utama di agy, Codex CLI agent kedua, pindah AI lewat file HANDOFF ini.
- Yang tidak disalin dari JakSim: zonasi RDTR DKI, logo brand Jakarta, TransJakarta, KRL, MRT. Penggantinya Trans Banyumas, angkot, kereta Stasiun Purwokerto.
- 25 Desember 2026: Perintah eksplisit Paduka Raja memulai fondasi di `D:\PurwokertoMiniatur` (dijalankan langsung di sesi utama).
- 25 Desember 2026: Batas kecamatan/desa enam wilayah menggunakan data terbuka resmi HDX/BPS/Kemendagri (`cod-ab-idn`, CC BY-IGO) karena OSM tidak memuat relasi `admin_level` kecamatan/desa di dalam Kabupaten Banyumas; elevasi menggunakan GeoTIFF resmi **EU Copernicus DEM GLO-30 (30 m)** dari AWS Open Data (menggantikan Open-Meteo yang terkena HTTP 429).

## Langkah berikutnya yang persis

1. Jalankan riset bukti tiga tahap (`docs/research/`) sebelum memodelkan landmark Tier A kawasan percontohan: **Alun-alun Purwokerto**, **Menara Teratai**, **Stasiun Purwokerto**, **Rita SuperMall**, dan **GOR Satria** (bagian tak terlihat wajib ditandai `UNKNOWN`).
2. Sebelum mengedit modul mana pun, cek kepemilikan dengan `node scripts/who-owns.mjs <query>` dan `node scripts/inspect-zone.mjs --district purwokerto-timur` (serta `purwokerto-barat`).
3. Mulai bangun detail skala ruang 1–6 (massa penuh termasuk belakang, kaca menjorok >= 0,45 m, atap, persil, vegetasi tiga lapis, koridor jalan & halte Trans Banyumas) di kawasan percontohan Alun-alun Purwokerto, lalu verifikasi kembali dengan `npm run check` dan inspeksi screenshot.

## Aturan memperbarui file ini

1. Setiap agent selesai satu tahap, pindahkan tahap itu ke Sudah selesai, tulis tahap berikutnya di Langkah berikutnya yang persis, dan ubah tanggal diperbarui di frontmatter.
2. Kalau berhenti di tengah tahap, tulis di Sedang dikerjakan: file apa yang disentuh, sudah sampai mana, apa yang belum terverifikasi, perintah terakhir yang dijalankan beserta hasilnya.
3. Keputusan baru dari Paduka Raja masuk ke Keputusan yang sudah diambil, jangan hanya disimpan di ingatan agent.
4. Jangan menghapus riwayat tahap selesai, tambahkan saja.
