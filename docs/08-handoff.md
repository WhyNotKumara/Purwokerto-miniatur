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
13. Kawasan percontohan awal **Alun-alun Purwokerto dan sekitarnya** (25 Desember 2026): 5 dokumen riset awal `docs/research/`, dataset pilot, kit bangunan & streetscape awal, HUD jam/cuaca & tilt-shift.
14. **Peningkatan paritas visual JakSim & kepadatan penuh 6 wilayah** (25 Desember 2026):
    - **Seluruh `85.243` tapak bangunan OSM unik di 6 wilayah tampil penuh** (batas 10.000/wilayah dihapus; dibagi dalam spatial chunk `1.000 m × 1.000 m`, shadow LOD `1.450 m`, muat bertahap ringan RAM 8 GB; `bespoke-shapes.json` memisahkan 12/13 tapak Tier A agar nol duplikasi; `data/raw/` tidak tersentuh).
    - **Variasi warna & tinggi bangunan**: tekstur netral `CanvasTexture` × warna vertex `Uint8` per bangunan (7 campuran atap Indonesia: terakota, espresso, slate, spandek seng, sage/teal metal, dak beton; 7 warna dinding tropis), tinggi bervariasi berdasarkan `osm:height`/`osm:levels`/tipe/luas, serta *ground-contact AO* di dasar dinding & atap.
    - **Permukaan tanah & sungai natural**: 2 canvas ground ter-bake (`2048×2048` makro + `2048×2048` inti kota) dengan rasterisasi `landPolys`, sawah, AO tapak bangunan, dan bantalan parkir (nol lahan krem kosong polos); sungai biru tua slate-teal (`MeshStandardMaterial`) bertanggul batu; jalan & marka flush `polygonOffset`; pin kartun di puncak Gunung Slamet dihapus.
    - **Vegetasi rapat & berjenjang (`14.670` pohon)**: kanopi tropis 3-lobe berbatang (`5` nuansa hijau olive/emerald) di kota & Dukuhwaluh, dibedakan dari **6.500 pinus 3-tier skala realistis (`14–26 m`)** di Baturraden dan lereng Gunung Slamet (`<= 2.050 m`).
    - **Pembaruan 7 dokumen riset Tier A (`docs/research/`, 2024–2026)** & pemodelan ulang landmark ke keadaan sekarang (bagian tak terlihat ditandai `UNKNOWN`):
      - **Alun-alun Purwokerto** (`w774902102`): poligon trapesium OSM asli, jalur pedestrian `6 m` Malioboro, rumput hijau terpadu (tanpa terpotong sudut chamfer), beringin sungsang selatan-tengah, air mancur lantai interaktif utara-barat laut, videotron Dinkominfo tenggara, tiang bendera, signage 3D `ALUN-ALUN PURWOKERTO`.
      - **Masjid Agung Baitussalam** (`w193845415`): 2 kubah besar timur–barat (**timur hijau beton, barat stainless silver** — tanpa 4 kubah sudut fiktif), 1 menara ramping, serambi lengkung menjorok.
      - **Pendopo Si Panji & Kantor Bupati** (`w190870205`): atap Joglo Tajug bersusun, Kuncungan menghadap timur, hierarki Pendopo → Pringgitan → Dalem Ageng & sayap Setda.
      - **Rita SuperMall** (`w196614979`): **menara Swiss-Belhotel fiktif dihapus**; diekstrusi persis di dalam poligon L-notched OSM asli (`inset 1,35–1,95 m`) sehingga **jalan belakang (Jl. Pereng), Jl. Jend. Soedirman, dan jalan samping 100% terbuka**; kaca biru menjorok, kanopi kaca spider-fitting, signage 3D `RITA SUPERMALL`, dan **atap ke-5 lengkap** (parapet, skylight atrium, teras kuliner pergola, sky garden, boks utilitas tertutup).
      - **Menara Pandang Teratai** (`114 m`), **Stasiun Purwokerto** (overcapping `300 m`, Hall Timur kaca, Skybridge `36×6 m` + inti lift/eskalator, Pintu Barat), **GOR Satria** (lintasan kerikil tanah, tribun kursi merah-biru, atap hanya sisi barat).
      - **Kampus I UMP Dukuhwaluh** (`outer-landmarks.js`, Kampus II Sokaraja di luar v0.1): Tower 10 lantai (`41,1 m / 53,3 m`), Masjid K.H. Ahmad Dahlan (`w211424676`), Auditorium Ukhuwah Islamiyah, Rektorat, gerbang dengan emblem pentagon & huruf 3D `UMP`.
      - **Lokawisata & Kebun Raya Baturraden** (`outer-landmarks.js`): menapak lereng Copernicus DEM (tidak didatarkan), plaza + huruf 3D `LOKAWISATA BATURRADEN`, Teater Alam Fokker F-28, Jembatan Merah, Taman Teratai, Pancuran Telu, Gedung Putih, Rumah Kaca, Joglo, Taman Labirin.
    - **Pencahayaan, label & verifikasi**: `THREE.AgXToneMapping`, shadow frustum mengikuti target terkuantisasi (`2048×2048`, `normalBias 0.18`), label prioritas bebas tumpuk (AABB), HUD jam/cuaca bergaya JakSim, default **Mode Ilustrasi**. Lulus Chrome WebGL2 (`0` page error, `0` console error, 5 screenshot sudut miring terinspeksi) dan `npm run check` (`8/8` test, `audit:perf` OK, `audit:geo` OK, `vite build` lulus).

## Catatan kekosongan data OSM per wilayah

Data mentah OSM **tidak diubah** dan **tidak ada bangunan karangan yang ditambahkan** untuk mengisi area kosong. Ringkasan faktual dari `osmGapReport` (`public/data/world-index.json`):

| Wilayah | Luas (km²) | Bangunan | Kepadatan (/km²) | Jalan | `landPolys` | Sungai | Catatan kekosongan OSM |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Purwokerto Utara | 9,71 | 15.476 | 1.593,8 | 1.144 | 131 | 33 | `99,9%` tinggi bangunan diestimasi deterministik (`osm:height`=1, `osm:levels`=19). |
| Purwokerto Barat | 8,04 | 13.794 | 1.715,7 | 1.155 | 28 | 24 | `landPolys` jarang; `99,9%` tinggi diestimasi (`osm:height`=0, `osm:levels`=8). |
| Purwokerto Selatan | 15,12 | 23.269 | 1.539,0 | 1.790 | 28 | 12 | `landPolys` jarang (28 poligon pada 15,12 km²); `100%` tinggi diestimasi (`osm:height`=2, `osm:levels`=2). |
| Purwokerto Timur | 8,27 | 13.294 | 1.607,5 | 1.226 | 90 | 13 | `99,9%` tinggi diestimasi (`osm:height`=4, `osm:levels`=10). |
| Dukuhwaluh | 1,94 | 2.493 | 1.285,1 | 181 | **0** | **0** | **`landPolys=0` dan `waterways=0`** di ekstrak OSM mentah (diisi tekstur sawah/halaman/apron kampus & pohon rapat tanpa mengarang bangunan); sebagian timur Kampus I UMP (`w1320772638`) melampaui batas timur desa Dukuhwaluh. |
| Baturraden | 46,10 | 16.917 | 367,0 | 977 | 104 | 61 | Perbukitan utara & hutan pinus (`107,5–3.093,2 m`) berkepadatan bangunan OSM rendah di luar koridor desa/wisata; `100%` tinggi diestimasi (`osm:levels`=3). |

## Sedang dikerjakan

Paritas visual JakSim dan kepadatan 6 wilayah v0.1 selesai & terverifikasi. Menunggu review screenshot oleh Paduka Raja sebelum perluasan kecamatan berikutnya.

## Belum dikerjakan

1. Penyempurnaan detail `UNKNOWN` Tier A (foto Street View interaktif langsung semua sisi, poligon tepat Menara Teratai & gedung per fakultas UMP, signage logo resmi Trans Banyumas/UMP/Unsoed/KAI dari aset SVG/vektor resmi).
2. Perluasan kecamatan berikutnya (ongoing, mis. Sokaraja termasuk Kampus II UMP, Karanglewas, Sumbang) — hanya setelah Paduka Raja menyetujui hasil visual 6 wilayah v0.1.
3. Nama proyek final, sementara PurwokertoSim (folder kerja `D:\PurwokertoMiniatur`).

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
- 25 Desember 2026: Acuan visual memakai `_reference/JakSim/docs/screenshots/` karena `docs/referensi-jaksim.png` belum ada di disk.
- 25 Desember 2026: Prioritas kualitas penuh 6 wilayah (`85.243` bangunan unik tanpa batas 10k, bentuk landmark keadaan 2024–2026, celah jalan belakang Rita SuperMall, variasi tekstur/warna) sebelum perluasan wilayah berikutnya.

## Langkah berikutnya yang persis

1. Review 5 screenshot v0.2 (`overview-6wilayah`, `alun-masjid`, `rita-supermall`, `dukuhwaluh-ump`, `baturraden-slamet`) bersama Paduka Raja.
2. Jika masih ada penyesuaian mikro visual/landmark, perbaiki langsung pada pemilik modul (`node scripts/who-owns.mjs <query>`).
3. Setelah disetujui, sempurnakan item `UNKNOWN` Tier A dengan foto Street View langsung atau mulai perluasan kecamatan berikutnya (naikkan versi di file ini).

## Aturan memperbarui file ini

1. Setiap agent selesai satu tahap, pindahkan tahap itu ke Sudah selesai, tulis tahap berikutnya di Langkah berikutnya yang persis, dan ubah tanggal diperbarui di frontmatter.
2. Kalau berhenti di tengah tahap, tulis di Sedang dikerjakan: file apa yang disentuh, sudah sampai mana, apa yang belum terverifikasi, perintah terakhir yang dijalankan beserta hasilnya.
3. Keputusan baru dari Paduka Raja masuk ke Keputusan yang sudah diambil, jangan hanya disimpan di ingatan agent.
4. Jangan menghapus riwayat tahap selesai, tambahkan saja.
