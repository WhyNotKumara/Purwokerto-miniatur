---
tags:
  - proyek
  - purwokertosim
  - handoff
diperbarui: 2026-12-25
---

# HANDOFF PurwokertoSim

File ini status bergerak proyek [[00-purwokertosim]]. AI mana pun yang melanjutkan proyek ini, agy, Codex, atau Cuking, wajib membaca file ini dan seluruh folder purwokertosim di Obsidian sebelum bekerja, lalu memperbarui dan menyinkronkan ketiga file handoff (`HANDOFF.md`, `docs/08-handoff.md`, dan `08-handoff.md` di vault Obsidian `C:\Users\marsa_kumara\Documents\Obsidian Vault\PwtMiniatur`) setiap selesai satu tahap sebelum berhenti. Konteks tetapnya ada di file 00 sampai 07, perintah install dan fondasinya di [[09-perintah-install-dan-fondasi]], file ini hanya status terakhirnya.

## Tujuan proyek

Simulasi kota miniatur seperti JakSim, versi Purwokerto. Cakupan aktif v0.1 adalah **lima wilayah**: **Purwokerto Timur, Purwokerto Barat, Purwokerto Selatan, Purwokerto Utara, dan Dukuhwaluh (termasuk UMP)** (total 43,08 km²), dengan **Gunung Slamet** sebagai latar utara dari data elevasi Copernicus. **Baturraden** (46,10 km² dari total 89,18 km²) dinonaktifkan sementara dari render, HUD, dan pemuatan wilayah v0.1 tanpa membuang datanya agar mudah diaktifkan kembali sebagai update versi berikutnya. Wilayah kecamatan lain menyusul ongoing setelah lima wilayah v0.1 selesai dan diterima Paduka Raja.

Versi awal ini versi 0.1, diputuskan Paduka Raja 25 Desember 2026. Update berikutnya menambah atau mengaktifkan kembali kecamatan satu per satu, tiap penambahan wilayah menaikkan versi dan dicatat di ketiga handoff. Gunung Slamet wajib ada sejak versi 0.1 sebagai latar utara dari data elevasi Copernicus, detail kawah dan jalur pendakian menyusul.

## Sudah selesai

1. Repo JakSim dan postingan Threads-nya dibaca baca-saja 25 Desember 2026, tanpa login, download, clone, atau install. Hasilnya di [[01-jaksim-referensi]].
2. Gaya visual ditetapkan diorama arsitektur miniatur, [[02-gaya-diorama-miniatur]].
3. Cara bangunan dibentuk dari kode dan data OSM dipahami, [[03-gambar-dan-kode-bangunan]].
4. Tools dan struktur file JakSim dicatat, [[04-tools-dan-teknologi]].
5. Rules AGENTS.md JakSim sembilan bagian dicatat persis, [[05-rules-agents-md]], dipakai sebagai fondasi rules proyek ini.
6. Wilayah, landmark, transportasi, tantangan elevasi Baturraden dicatat, [[06-wilayah-purwokerto-dukuhwaluh-baturraden]].
7. Cakupan awal wilayah diputuskan Paduka Raja 25 Desember 2026, [[07-keputusan-terbuka]].
8. Folder catatan Obsidian purwokertosim isi 8 file dibuat dan sudah diimpor Paduka Raja ke vault-nya, graph view terverifikasi dari screenshot-nya 25 Desember 2026.
9. Rekomendasi alat kerja: utama di agy karena vault dan folder laptop sudah di sana, Codex CLI sebagai agent kedua. Cara install Codex CLI Windows sudah diberikan, status pemasangannya belum terkonfirmasi.
10. File perintah lengkap dibuat 25 Desember 2026, [[09-perintah-install-dan-fondasi]]: prompt cek dulu, prompt fondasi, unduh OSM dan elevasi gratis, npm, install Codex CLI.
11. AGENTS.md siap pakai versi Purwokerto dibuat 25 Desember 2026 dari rules JakSim, konteks wilayah lokal, landmark dan transportasi lokal, ditaruh di root folder proyek.
12. Fondasi PurwokertoSim versi 0.1 selesai di `D:\PurwokertoMiniatur` (25 Desember 2026, commit `1fbe46d`).
13. Kawasan percontohan awal **Alun-alun Purwokerto dan sekitarnya** (25 Desember 2026, commit `92d9a7c`).
14. **Peningkatan paritas visual JakSim & kepadatan penuh 6 wilayah** (25 Desember 2026, commit `99cb070`).
15. **Tahap 1 — Penggabungan Data OSM + Overture Maps Foundation, Deduplikasi Poligon & Atribusi** (25 Desember 2026, commit `e0fa940`): total bangunan 6 wilayah naik **`85.243` → `115.215` (`+29.972` / `+35,2%` tapak nyata)**, `21` diperkaya, nol duplikasi ID/bespoke leak; atribusi resmi ODbL / CDLA-Permissive-2.0.
16. **Tahap 2 — Kepadatan, Sawah Berpetak, Hutan Kota Emerald, Pinus Rapat & Pejalan Kaki Hidup** (25 Desember 2026, commit `19691f7`): vegetasi melonjak **`14.670` → `39.445` pohon & semak**, sawah berpetak `128×128`, kotak `fillRect` Dukuhwaluh dihapus, **`240` pejalan kaki animasi** + bayangan kontak (2 draw call).
17. **Tahap 3 — Mode Cerah Secerah JakSim (PMREM Sky IBL), Atap Limasan Overhanging, Geometri Fasad 3D, Tilt-Shift & Awan Miniatur** (25 Desember 2026, commit `b255dc2`): procedural PMREM sky IBL, kalibrasi `AgXToneMapping`, palet cerah & kaca reflektif cerulean, atap limasan overhanging berbubungan, cornice band, podium 2-tier komersial, tilt-shift 24% (nonaktif di `overview`), dan 18 awan kumulus miniatur.
18. **Tahap 4 — Harmoni Landmark Tier A, Audit Koridor Komersial (Overture) & Polish Akhir Paritas JakSim** (25 Desember 2026, commit `cd9584c`):
    - `src/engine/renderer.js`: kontras bayangan lebih tegas ala JakSim (`hemiLight 0.95 → 0.72`, `rimLight 0.48 → 0.28`).
    - `src/world/clouds-miniature.js`: awan makro lebih fluffy & lembut (`5.8×`, `opacity 0.74`).
    - `src/world/terrain-engine.js` & `src/main.js`: modulasi sawah Banyumas halus melintasi batas timur Dukuhwaluh + feathering tepi batas desa + framing Kampus I UMP lebih fokus.
    - `src/styles/main.css`: `transition: none` pada `.pill-btn` sehingga tombol preset aktif tanpa lag.
    - `src/world/landmarks/alun-alun-landmarks.js`: kubah timur hijau beton Masjid Agung Baitussalam dicerahkan (`#2d7a52`); kubah stainless steel barat & kaca biru Rita SuperMall memantulkan PMREM sky IBL.
    - `docs/research/koridor-komersial-purwokerto.md`: audit faktual koridor komersial utama OSM + Overture Maps.
19. **Revisi v0.1 setelah review, tahap sungai dan jembatan** (25 Desember 2026, `096ab47`). Medan Copernicus dipotong secara geometris pada jalur air terbuka. Mesh tebing dan dasar menyambung ke grade tepi. Anotasi jembatan OSM dihubungkan ke sungai yang berpotongan. Air berada di bawah dek. Jembatan Jalan Jenderal Sudirman di Kali Kranji memakai dimensi lebar dan jumlah bentang dari inventaris DPU Banyumas. Bukti awal `docs/screenshots/rev01-jembatan-kranji.png`.
20. **Tahap saringan data** (25 Desember 2026, `92afcbb`). Saringan lifecycle diterapkan pada data jalan, rel, dan bangunan, serta mencegah tapak duplikat Overture memasukkan kembali eks Stasiun Purwokerto Timur. Data rel reguler pada indeks utama berubah dari 95 menjadi 65 segmen. Bukti `docs/screenshots/rev02-stasiun-purwokerto.png`.
21. **Tahap visual gedung** (25 Desember 2026, `e481aee`). Membandingkan `site-cohorts-after.jpg` dan `bundaran-hi-thamrin-cbd.jpg` di screenshot resmi JakSim. Hasil mencakup genting terakota beragam, atap pelana untuk tipe pelana, dinding dan kaca komersial berbeda, serta jendela dan ambang 3D yang dibangun di sekitar target kamera. Mode Cerah dikalibrasi ulang. Bukti `docs/screenshots/rev02-koridor-jenderal-sudirman.png`.
22. **Tahap signage dan tapak Tier A** (25 Desember 2026, `de6cd3e`). Fasad utara Rita SuperMall memakai emblem biru-merah dan huruf kanal merah berdasarkan foto 2023 dan 2025. Gedung Rektorat Unsoed memakai tapak OSM/Overture w190030574, fasad dari foto 2026, dan huruf REKTORAT. UMP Tower diperbaiki ke tapak w863181568, dengan huruf emas dan mahkota bulan sabit seperti foto 2025. Label serta kamera Unsoed, UMP, dan Rita tersedia dari HUD. Tapak landmark dikeluarkan dari kit generik untuk menghindari duplikasi massa.
23. **Verifikasi revisi v0.1 (6 wilayah awal)** (25 Desember 2026, `de6cd3e` / `067176b`). `npm run check` lulus 11 tes, audit geo, audit 16 berkas mentah, dan Vite. Chrome WebGL2 memverifikasi 115.255 bangunan prosedural dengan JS heap 449 MiB. Bukti awal tersimpan di `docs/screenshots/v01-final-*.png`.
24. **Penonaktifan Baturraden dari v0.1 & Pencatatan Keputusan Baru** (25 Desember 2026):
    - `AGENTS.md`, `HANDOFF.md`, `docs/08-handoff.md`, dan `08-handoff.md` di vault Obsidian diperbarui dan disinkronkan dengan seluruh keputusan baru Paduka Raja (5 wilayah aktif v0.1, Baturraden nonaktif sementara tanpa membuang data, Gunung Slamet tetap latar utara, urutan detailing 5 bagian satu per satu, standar riset foto 2022–2026, pengecualian signage Gacoan & Dikichi, penyeberangan air tanpa tag jembatan dilaporkan `UNKNOWN` tanpa dikarang, perbaikan mikro Jembatan Kranji dikerjakan pada bagian wilayahnya).
    - `src/config.js`: menambahkan `ACTIVE_DISTRICT_SLUGS` (5 wilayah: `purwokerto-timur`, `purwokerto-barat`, `purwokerto-utara`, `purwokerto-selatan`, `dukuhwaluh`), `DISABLED_DISTRICT_SLUGS` (`['baturraden']`), dan helper `isDistrictActive()`.
    - `src/main.js` & `src/world/landmarks/outer-landmarks.js`: menyaring `worldIndex` (distrik, jalan spine, jembatan, area sungai, dan pemotongan jalur sungai agar tidak menembus lereng Baturraden nonaktif), menonaktifkan fetch `baturraden.json` serta render `landmark-baturraden-complex` tanpa membuang data mentah maupun hasil kompilasi (`data/raw/*`, `public/data/districts/baturraden.json`, `public/data/terrain-dem.json`, `docs/research/lokawisata-baturraden.md`), dan menyempurnakan framing `overview` 5 wilayah + Gunung Slamet.
    - `src/ui/hud.js`: mengubah tombol & judul drawer `6 Wilayah` → `5 Wilayah`, menyembunyikan tombol preset dan label 3D Baturraden saat nonaktif, mempertahankan tombol `+ Slamet`, kompas `U · Slamet`, dan label puncak `▲ Gunung Slamet 3428 mdpl · Utara`.
    - `tests/foundation.test.mjs`, `scripts/verify-browser.mjs`, `package.json`: menambahkan tes konfigurasi 5 wilayah aktif & keutuhan `baturraden.json` di disk, serta menyesuaikan verifikasi browser Chrome WebGL2 ke 5 wilayah aktif.
    - **Verifikasi lulus penuh**: `npm run check` (`12/12` tes, `audit:perf` OK 15 src / 11 script / 16 file mentah SHA-256 utuh, `audit:geo` OK 6/6 data kompilasi utuh di disk termasuk cadangan Baturraden & DEM Gunung Slamet 3.428 mdpl, `vite build` 3,18 dtk) dan Chrome WebGL2 (`verify-browser.mjs`: `0` page error, `0` console error, `5/5` distrik aktif dimuat berurutan, `baturraden.json` tidak di-fetch, `92.062` bangunan prosedural, `24.535` pohon/semak, `77` kendaraan, `397` pejalan kaki, JS heap turun dari `449 MiB` → `281 MiB`).
    - Bukti Mode Cerah miring terinspeksi penuh di `docs/screenshots/v01-5wilayah-overview-5wilayah-slamet.png` dan `docs/screenshots/v01-5wilayah-alun-slamet.png`.
25. **Audit & Pendaftaran Sumber Referensi Foto Resmi `D:\PurwokertoMiniatur\bahan`** (25 Desember 2026):
    - Audit baca-saja terhadap `D:\PurwokertoMiniatur\bahan`: total **42 file** (`3` `00-readme.md` + `39` foto `.jpg`, Google Maps satelit & Google Street View April–Mei 2026, dengan item bertanda 2024 dan 2017):
      - `bahan/alun-alun-rita/`: `00-readme.md` + `8` foto `.jpg` (April 2026) — Bagian 4 Purwokerto Selatan (termasuk `#08` `Makam Ragasemangsang`).
      - `bahan/kampus-ump-unsoed/unsoed-grendeng/`: `00-readme.md` + `13` foto `.jpg` (10 foto Mei 2026 + 3 foto 2024: `#04` Jan 2024, `#09` Mar 2024, `#13` Feb 2024) — Bagian 3 Purwokerto Utara.
      - `bahan/kampus-ump-unsoed/ump-dukuhwaluh/`: `00-readme.md` + `18` foto `.jpg` (13 foto Mei 2026 + 5 foto Mei 2017 bertanda khusus: `#10`–`#13`, `#18`) — Bagian 5 Dukuhwaluh & UMP.
      - `bahan/stasiun-tugu/`: **belum ada di disk** (menunggu disalin Paduka Raja; menjadi gerbang wajib sebelum Bagian 2 Purwokerto Barat).
    - Perbaikan nama file foto `#08` di `bahan/alun-alun-rita/00-readme.md` dari `08-sudut-jl-kabupaten-raga-semangsang.jpg` menjadi `08-makam-ragasemangsang-di-pertigaan-jl-kabupaten-raga-semangsang.jpg` agar cocok persis dengan file aktual di disk (tidak ada teks lain yang diubah).
    - Pencatatan resmi `D:\PurwokertoMiniatur\bahan`, inventaris folder, 6 aturan pakai resmi (termasuk aturan ikonik `Makam Ragasemangsang` dan gerbang `bahan/stasiun-tugu/`) ke `AGENTS.md` serta sinkronisasi identik byte-for-byte di ketiga file handoff (`HANDOFF.md`, `docs/08-handoff.md`, dan `08-handoff.md` di vault Obsidian).

## Statistik wilayah v0.1 (5 wilayah aktif + 1 arsip nonaktif)

| Status | Wilayah | Luas (km²) | Bangunan OSM | Overture Enriched | Overture Added | Total Bangunan | Segmen Jalan OSM | Rel Aktif | Fitur Air | Jembatan OSM | Penyeberangan `UNKNOWN` | Disaring (Bgn / Jln / Rel / Ovt) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Aktif (1) | **Purwokerto Timur** | 8,27 | 13.293 | 3 | +6.369 | **19.662** | 1.242 | 0 | 13 | 16 | 0 | 1 / 0 / 26 / 1 |
| Aktif (2) | **Purwokerto Barat** | 8,04 | 13.794 | 1 | +5.012 | **18.806** | 1.172 | 47 | 24 | 51 | 1 | 0 / 0 / 8 / 0 |
| Aktif (3) | **Purwokerto Utara** | 9,71 | 15.475 | 16 | +4.602 | **20.077** | 1.172 | 0 | 29 | 19 | 4 | 0 / 0 / 0 / 0 |
| Aktif (4) | **Purwokerto Selatan** | 15,12 | 23.269 | 0 | +6.885 | **30.154** | 1.795 | 0 | 8 | 14 | 0 | 0 / 0 / 12 / 0 |
| Aktif (5) | **Dukuhwaluh (UMP)** | 1,94 | 2.492 | 0 | +871 | **3.363** | 182 | 0 | 1 | 1 | 0 | 0 / 0 / 0 / 0 |
| **Subtotal Aktif** | **5 Wilayah v0.1** | **43,08** | **68.323** | **20** | **+23.739** | **92.062** | **5.563** | **47** | **75*** | **101** | **5** | **1 / 0 / 46 / 1** |
| Nonaktif (arsip) | Baturraden (data disimpan) | 46,10 | 16.917 | 1 | +6.276 | 23.193 | 1.095 | 0 | 67 | 21 | 9 | 0 / 0 / 6 / 0 |
| Total di disk | 6 wilayah tersimpan | 89,18 | 85.240 | 21 | +30.015 | 115.255 | 6.658 | 47 | 124 unik | 122 | 14 | 1 / 0 / 52 / 1 |

\*Fitur air dapat melintasi batas kecamatan. Riset sungai, jembatan, dan rel ada di `docs/research/sungai-dan-jembatan.md` serta `docs/research/stasiun-purwokerto.md`. Penyeberangan air tanpa tag jembatan di OSM (`5` di 5 wilayah aktif, `9` di arsip Baturraden) **tidak dikarang jembatannya** dan tetap dicatat sebagai `UNKNOWN`.

## Sedang dikerjakan

Tahap **Penonaktifan Baturraden dari v0.1** serta **audit & pendaftaran sumber referensi foto resmi `D:\PurwokertoMiniatur\bahan`** selesai; menunggu persetujuan Paduka Raja sebelum masuk ke **Bagian 1: Detailing Purwokerto Timur**.

## Belum dikerjakan

1. **Detailing v0.1 per bagian (urutan tetap, satu per satu menunggu persetujuan):**
   - **Bagian 1 — Purwokerto Timur:** GOR Satria dan sekitarnya, bangunan biasa bervariasi, jalan/gang OSM, vegetasi rapat, sungai/jembatan, nol tanah krem kosong. *(Belum ada folder di `bahan/` → riset foto 2022–2026 via web search.)*
   - **Bagian 2 — Purwokerto Barat:** Stasiun Purwokerto & rel aktif saja (saring `disused`/`abandoned`/`demolished`/`razed`/`construction`), bangunan/jalan/vegetasi/sungai/jembatan (termasuk perbaikan mikro Jembatan Kranji pada wilayah terkait bila masuk koridornya). **[GERBANG WAJIB: `bahan/stasiun-tugu/` belum ada — menunggu disalin Paduka Raja. DILARANG mulai Bagian 2 sebelum folder `bahan/stasiun-tugu/` ada di disk serta `00-readme.md` dan seluruh fotonya dibaca.]**
   - **Bagian 3 — Purwokerto Utara:** koridor Jl. HR Bunyamin dan kampus Unsoed (signage Unsoed 3D), bangunan/jalan/vegetasi/sungai/jembatan. *(Wajib baca `bahan/kampus-ump-unsoed/unsoed-grendeng/00-readme.md` + 13 foto; ikuti gerbang lengkung merah-putih Mei 2026 `#05`, bukan abu-abu Feb 2024 `#13`; lengkapi sudut kosong seperti rektorat dekat & belakang/atap via web search.)*
   - **Bagian 4 — Purwokerto Selatan:** Alun-alun kondisi sekarang, Masjid Agung, Pendopo, Menara Teratai, Rita SuperMall + signage 3D, jalan belakang Rita tetap terbuka tidak menyatu gedung, **`Makam Ragasemangsang`** persis di tengah pertigaan Jl. Kabupaten × Jl. Raga Semangsang (jalan membelah mengitarinya, jangan digeser/dihilangkan, label `Makam Ragasemangsang`, kisah asal-usul sebagai legenda warga), perbaikan mikro Jembatan Kranji (di koridor Jl. Jend. Soedirman/Kali Kranji), bangunan/jalan/vegetasi/sungai/jembatan. *(Wajib baca `bahan/alun-alun-rita/00-readme.md` + 8 foto; lengkapi Menara Teratai & belakang/atap via web search.)*
   - **Bagian 5 — Dukuhwaluh & UMP:** UMP Kampus I, Masjid K.H. Ahmad Dahlan, auditorium, rektorat/Kantor Pusat, Gedung Prof. Baedhowi, UMP Tower, gerbang, signage UMP 3D, bangunan/jalan/vegetasi/sungai/jembatan. *(Wajib baca `bahan/kampus-ump-unsoed/ump-dukuhwaluh/00-readme.md` + 18 foto; 5 foto Mei 2017 `#10`–`#13` & `#18` hanya acuan bentuk dasar & nama — wajib cek warna/keadaan sekarang terhadap foto 2026/web search; nama gedung `#13` tetap `UNKNOWN`.)*
2. **Menunggu salinan `bahan/stasiun-tugu/` dari Paduka Raja** (gerbang prasyarat mutlak sebelum memulai Bagian 2 Purwokerto Barat).
3. Item `UNKNOWN` terverifikasi jujur: `5` perpotongan air tanpa tag jembatan di 5 wilayah aktif (tidak dikarang jembatannya), profil kedalaman sungai terukur, sisi belakang/atap landmark yang belum punya foto, gedung tanpa nama pada `bahan/kampus-ump-unsoed/ump-dukuhwaluh/13-gedung-atap-limasan-parkir-motor-2017.jpg`, dan logo SVG resmi `Trans Banyumas` / `UMP` / `Unsoed` / `KAI`.
4. Pengaktifan kembali **Baturraden** (46,10 km²) sebagai update versi berikutnya, serta perluasan kecamatan baru (`Sokaraja` termasuk Kampus II UMP, `Karanglewas`, `Sumbang`, dll.) — **hanya atas perintah eksplisit Paduka Raja** setelah 5 wilayah v0.1 selesai dan diterima.
5. Nama proyek final, sementara PurwokertoSim (folder kerja `D:\PurwokertoMiniatur`).

## Keputusan yang sudah diambil

- Gaya diorama arsitektur miniatur, Mode Cerah terang bayangan tegas dengan tilt-shift miniatur, mengacu **hanya** pada screenshot resmi JakSim di `_reference/JakSim/docs/screenshots`. Dua mode Realism dan Ilustrasi (default `ilustrasi` untuk ASUS Vivobook Go 14 RAM 8 GB grafis terintegrasi).
- Bangunan biasa dibangkitkan prosedural dari tapak OSM + Overture Maps Foundation (ODbL); jumlah bangunan tidak boleh berkurang dari OSM + Overture (pemuatan bertahap & LOD boleh, memotong data tidak boleh). Data mentah OSM dan Overture tidak boleh diubah; penyaringan lifecycle dilakukan di pipeline kompilasi dan dilaporkan per wilayah.
- Rules AGENTS.md JakSim dipakai dengan konteks Purwokerto. Tools: Three.js, Vite, OSM, Overture Maps, elevasi Copernicus, deploy Vercel. Tidak download/install kode luar tanpa perintah eksplisit Paduka Raja.
- Kerja utama di agy, Codex CLI agent kedua, pindah AI lewat ketiga file handoff yang selalu sinkron.
- **25 Desember 2026 (Keputusan baru Paduka Raja):**
  - **Baturraden dinonaktifkan sementara dari v0.1** (render, HUD, pemuatan wilayah) karena terlalu besar (46,10 km² dari 89,18 km²). Datanya tidak dibuang agar mudah diaktifkan kembali sebagai update versi berikutnya. **Gunung Slamet tetap menjadi latar utara v0.1** dari DEM Copernicus.
  - **Wilayah aktif v0.1 menjadi 5 wilayah:** Purwokerto Timur, Purwokerto Barat, Purwokerto Selatan, Purwokerto Utara, dan Dukuhwaluh termasuk UMP. Tidak menambah kecamatan baru sebelum 5 wilayah ini diterima.
  - **Detailing dikerjakan per bagian secara berurutan:** Purwokerto Timur → Purwokerto Barat → Purwokerto Utara → Purwokerto Selatan → Dukuhwaluh & UMP. Satu bagian tuntas, diverifikasi (`npm run check`, screenshot bukti Mode Cerah miring beberapa sudut), commit bersih, ketiga handoff sinkron, lalu **berhenti dan laporkan untuk persetujuan** sebelum pindah ke bagian berikutnya.
  - **Riset foto asli wajib (2022–2026, utamakan 2026 bila ada):** foto hanya sebagai referensi riset, tidak ditempel jadi tekstur. Sumber dan tanggal foto dicatat di `docs/research/`. Bagian tanpa bukti ditandai `UNKNOWN`, dilarang menebak atau mengarang nama tenant/signage.
  - **Pengecualian merek dagang:** **Gacoan** dan **Dikichi** dikecualikan dulu, jangan dibuat signage-nya.
  - **Standar detailing tiap bagian:** variasi bentuk & warna atap (limasan/pelana/datar, tidak seragam merah), warna dinding bervariasi, jendela & pintu geometri 3D menonjol/menjorok, pembedaan rumah/ruko/gedung besar & koridor komersial; landmark kode khusus semua sisi + signage 3D huruf timbul (bukan PNG datar); jalan belakang Rita tetap terbuka; nol tanah krem kosong; semua jalan & gang OSM tampil di semua zoom (laporkan jumlah segmen & kekurangan data OSM tanpa mengarang gang); vegetasi rapat bervariasi (bukan titik jarang & bukan bola permen karet); sungai cekung bertebing/tanggul + jembatan OSM lengkap; **penyeberangan air tanpa tag jembatan jangan dikarang jembatannya, laporkan sebagai `UNKNOWN`**; perbaikan mikro Jembatan Kranji dikerjakan nanti di bagian wilayahnya.
- **25 Desember 2026 — Sumber referensi foto resmi `D:\PurwokertoMiniatur\bahan` & 6 aturan pakainya:**
  - **Inventaris teraudit:** `42` file (`3` `00-readme.md` + `39` foto `.jpg`, Google Maps satelit & Street View Apr–Mei 2026, dengan item bertanda 2024 & 2017):
    - `bahan/alun-alun-rita/`: `8` foto (Apr 2026) + `00-readme.md` (Bagian 4 Purwokerto Selatan).
    - `bahan/kampus-ump-unsoed/unsoed-grendeng/`: `13` foto (10 Mei 2026 + 3 bertanda Jan/Feb/Mar 2024) + `00-readme.md` (Bagian 3 Purwokerto Utara).
    - `bahan/kampus-ump-unsoed/ump-dukuhwaluh/`: `18` foto (13 Mei 2026 + 5 bertanda Mei 2017: `#10`–`#13`, `#18`) + `00-readme.md` (Bagian 5 Dukuhwaluh & UMP).
    - `bahan/stasiun-tugu/`: **belum ada** — menunggu disalin Paduka Raja (Bagian 2 Purwokerto Barat).
    - Bagian 1 Purwokerto Timur: belum ada folder di `bahan/` (pakai web search).
  - **Aturan 1 (Referensi mata saja):** Foto hanya acuan mata — **dilarang menempel sebagai tekstur** dan **dilarang didistribusikan sebagai aset**; bangun ulang bangunan, atap, warna, jendela, dan signage 3D di kode mengikuti foto.
  - **Aturan 2 (Wajib baca `00-readme.md` + seluruh foto & gerbang Bagian 2):** Sebelum detailing tiap bagian, wajib membaca `00-readme.md` dan menginspeksi seluruh foto di folder bagian tersebut (mapping: Bagian 1 web search; Bagian 2 `bahan/stasiun-tugu/` — **DILARANG mulai Bagian 2 sebelum Paduka Raja menyalin folder ini dan `00-readme.md` + seluruh fotonya dibaca**; Bagian 3 `unsoed-grendeng/` 13 foto; Bagian 4 `alun-alun-rita/` 8 foto; Bagian 5 `ump-dukuhwaluh/` 18 foto).
  - **Aturan 3 (Web search pelengkap & prioritas konflik):** Web search tetap melengkapi sudut yang belum ada (terutama belakang & atap landmark, 2022 ke atas utamakan 2026, sumber & tanggal dicatat di `docs/research/`). Jika foto `bahan/` bertentangan dengan web search, **foto `bahan/` menang** (lebih baru & pilihan langsung Paduka Raja). Bagian tak terverifikasi tetap `UNKNOWN`; dilarang menebak/mengarang tenant atau signage.
  - **Aturan 4 (Disiplin foto 2017 & 2024 vs 2026):** 5 foto Mei 2017 di `ump-dukuhwaluh/` (`#10`–`#13`, `#18`) hanya acuan bentuk dasar & nama — wajib cek warna/keadaan sekarang terhadap foto 2026 atau web search terlebih dahulu (`#13` nama tak terbaca tetap `UNKNOWN`). Di `unsoed-grendeng/`, foto `#13` Feb 2024 (busur abu-abu) kalah oleh `#05` Mei 2026 (busur merah-putih) → **ikuti Mei 2026**.
  - **Aturan 5 (`Makam Ragasemangsang` ikonik):** Modelkan `Makam Ragasemangsang` **PERSIS di tengah pertigaan Jl. Kabupaten × Jl. Raga Semangsang**, **JANGAN** digeser ke tepi jalan, **JANGAN** dihilangkan demi kelancaran jalan; jalan memang membelah mengitarinya; beri label `Makam Ragasemangsang`; perlakukan cerita asal-usulnya sebagai **legenda warga**, bukan fakta pasti.
  - **Aturan 6 (Pencatatan resmi):** `D:\PurwokertoMiniatur\bahan` tercatat resmi di `AGENTS.md` dan ketiga file handoff yang selalu sinkron sebagai sumber referensi foto resmi untuk sesi-sesi berikutnya.

## Langkah berikutnya yang persis

1. **Menunggu persetujuan Paduka Raja** atas hasil penonaktifan Baturraden dari v0.1 dan pendaftaran resmi `D:\PurwokertoMiniatur\bahan` (cek bukti di `docs/screenshots/v01-5wilayah-overview-5wilayah-slamet.png` dan `docs/screenshots/v01-5wilayah-alun-slamet.png`, atau jalankan `npm run dev` di `D:\PurwokertoMiniatur` lalu buka `http://127.0.0.1:8098/`).
2. Setelah disetujui, mulai **Bagian 1 — Detailing Purwokerto Timur** (jangan menyentuh bagian lain):
   - Karena belum ada folder untuk Purwokerto Timur di `bahan/`, lakukan riset foto asli 2022–2026 semua sisi (termasuk belakang dan atap) via web search untuk **GOR Satria Purwokerto** dan koridor/kawasan Purwokerto Timur, catat sumber dan tanggal foto di `docs/research/gor-satria.md` (dan dokumen riset kawasan bila diperlukan); tandai bagian tanpa bukti sebagai `UNKNOWN`.
   - Audit kepemilikan (`scripts/who-owns.mjs`, `scripts/inspect-zone.mjs`), hitung & laporkan jumlah bangunan OSM + Overture, segmen jalan/gang, rel tersaring, sungai, jembatan OSM, dan kekurangan data di Purwokerto Timur.
   - Kerjakan detailing Purwokerto Timur sampai tuntas (GOR Satria & sekitarnya, bangunan biasa, koridor komersial tanpa signage Gacoan/Dikichi, tanah/jalan/gang/marka/zebra cross, vegetasi rapat, sungai & jembatan), verifikasi `npm run check` + screenshot Mode Cerah miring beberapa sudut, sinkronkan ketiga handoff, commit bersih, lalu berhenti dan laporkan untuk persetujuan sebelum lanjut ke Bagian 2 (Purwokerto Barat).
3. **Gerbang prasyarat Bagian 2–5:** **DILARANG memulai Bagian 2 (Purwokerto Barat)** sebelum Paduka Raja menyalin folder `bahan/stasiun-tugu/` ke `D:\PurwokertoMiniatur\bahan\stasiun-tugu\` dan agent membaca `00-readme.md` beserta seluruh fotonya. Untuk Bagian 3 (`unsoed-grendeng/`), Bagian 4 (`alun-alun-rita/` termasuk aturan ikonik `Makam Ragasemangsang`), dan Bagian 5 (`ump-dukuhwaluh/` termasuk verifikasi 5 foto 2017), wajib membaca `00-readme.md` dan menginspeksi seluruh foto di folder terkait sebelum mulai mengedit.

## Aturan memperbarui file ini

1. Setiap agent selesai satu tahap, pindahkan tahap itu ke Sudah selesai, tulis tahap berikutnya di Langkah berikutnya yang persis, dan ubah tanggal diperbarui di frontmatter.
2. Kalau berhenti di tengah tahap, tulis di Sedang dikerjakan: file apa yang disentuh, sudah sampai mana, apa yang belum terverifikasi, perintah terakhir yang dijalankan beserta hasilnya.
3. Keputusan baru dari Paduka Raja masuk ke Keputusan yang sudah diambil, jangan hanya disimpan di ingatan agent.
4. Jangan menghapus riwayat tahap selesai, tambahkan saja.
5. Pastikan ketiga file handoff (`HANDOFF.md`, `docs/08-handoff.md`, dan `C:\Users\marsa_kumara\Documents\Obsidian Vault\PwtMiniatur\08-handoff.md`) selalu identik dan sinkron.
