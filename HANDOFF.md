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
12. Fondasi PurwokertoSim versi 0.1 selesai di `D:\PurwokertoMiniatur` (25 Desember 2026, commit `1fbe46d`).
13. Kawasan percontohan awal **Alun-alun Purwokerto dan sekitarnya** (25 Desember 2026, commit `92d9a7c`).
14. **Peningkatan paritas visual JakSim & kepadatan penuh 6 wilayah** (25 Desember 2026, commit `99cb070`): seluruh `85.243` tapak OSM unik, 7 dokumen riset Tier A (`docs/research/`, 2024–2026), dan pemodelan ulang landmark ke keadaan sekarang.
15. **Tahap 1 — Penggabungan Data OSM + Overture Maps Foundation, Deduplikasi Poligon & Atribusi** (25 Desember 2026, commit `e0fa940`):
    - Pure Node.js v24 HTTP-range GeoParquet reader (`scripts/lib/geoparquet-range-reader.mjs`) membaca rilis **Overture Maps `2026-12-16.0`** (`245.296` fitur mentah utuh di `data/raw/overture/buildings-banyumas.raw.geojson`, `89,58 MB`, SHA-256 `cb0f601a1bfe…`).
    - Total bangunan 6 wilayah naik **`85.243` → `115.215` (`+29.972` / `+35,2%` tapak nyata)**, `21` diperkaya, nol duplikasi ID/bespoke leak; atribusi resmi ODbL / CDLA-Permissive-2.0 ditambahkan.
16. **Tahap 2 — Kepadatan, Sawah Berpetak, Hutan Kota Emerald, Pinus Rapat & Pejalan Kaki Hidup** (25 Desember 2026):
    - `src/world/terrain-engine.js`: palet elevasi/landuse lebih cerah (`STOP_PLAIN=#84927c`, `STOP_FOOTHILL=#5e984a`, `STOP_PINE=#34703e`), generator **sawah berpetak 128×128** (6 nuansa hijau padi, pematang, garis irigasi), **kotak `fillRect` kaku di foreground Dukuhwaluh dihapus** & diganti halaman kampus organik ber-feather + apron beton plaza UMP, **feathering batas `landPolys` hutan/taman**, dan artikulasi sub-lot halaman/parkir kota deterministik.
    - `src/world/district-builder.js`: sel grid eksklusi pohon diperkecil **`10 m → 4 m`**, palet dedaunan tropis emerald/chartreuse cerah + AO kanopi terangkat, geometri **SphereGeometry low-poly halus** (pangkas ~3 juta segitiga demi RAM 8 GB), semak understory (`trees-shrubs-*`), pass `pohon pekarangan` di halaman belakang bangunan, dan lonjakan vegetasi dari **`14.670` → `39.445` pohon & semak** (`4.200` target/kecamatan kota, `2.200` Dukuhwaluh, `12.500` pinus Baturraden).
    - `src/world/pilot-streetscape.js`: **`240` pejalan kaki animasi (`pejalan kaki`)** instanced + bayangan kontak (hanya 2 draw call total) di Alun-alun Malioboro walkway, Jl. Jend. Soedirman, depan Rita SuperMall, halaman Masjid Baitussalam/Pendopo, dan Kampus I UMP Dukuhwaluh.
    - `src/ui/hud.js` & `src/styles/main.css`: eksklusi label agar tidak terpotong di belakang dock kiri-bawah/bar atas (`Lokawisata Baturraden` bersih), transisi tombol preset lebih responsif.
    - Verifikasi lulus penuh: `npm run check` (`9/9` tes, `audit:perf` OK 16 file mentah utuh, `audit:geo` OK `115.215` bangunan, `vite build` lulus) dan Chrome WebGL2 (`verify-browser.mjs`: `0` page error, `0` console error, 6/6 distrik, `115.215` bangunan, `39.445` pohon/semak, `77` kendaraan, `240` pejalan kaki, 5 screenshot `purwokertosim-t2-*.png` terinspeksi).

## Statistik Penggabungan OSM + Overture Maps (Tahap 1)

Data mentah OSM, HDX/BPS, Copernicus DEM, dan Overture Maps **tidak diubah**.

| Wilayah | Luas (km²) | OSM | Overture Enriched | Overture Added | Total Sesudah Dedup | Kepadatan (/km²) | `landPolys` | Sungai |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Purwokerto Utara | 9,71 | 15.476 | 16 | +4.602 | **20.078** | 2.067,8 | 131 | 33 |
| Purwokerto Barat | 8,04 | 13.794 | 1 | +5.007 | **18.801** | 2.338,4 | 28 | 24 |
| Purwokerto Selatan | 15,12 | 23.269 | 0 | +6.874 | **30.143** | 1.993,6 | 28 | 12 |
| Purwokerto Timur | 8,27 | 13.294 | 3 | +6.341 | **19.635** | 2.374,2 | 90 | 13 |
| Dukuhwaluh | 1,94 | 2.493 | 0 | +872 | **3.365** | 1.734,5 | **0** | **0** |
| Baturraden | 46,10 | 16.917 | 1 | +6.276 | **23.193** | 503,1 | 104 | 61 |
| **TOTAL** | **89,18** | **85.243** | **21** | **+29.972** | **115.215** | — | **381** | **143** |

## Sedang dikerjakan

Tahap 2 selesai & terverifikasi. Bersiap masuk **Tahap 3 — Pencahayaan Mode Cerah Secerah JakSim, Fasad Geometri 3D, Atap Limasan Overhanging, Tilt-Shift & Awan Miniatur**.

## Belum dikerjakan

1. **Tahap 3 — Tekstur & pencahayaan setara JakSim** (resep `jaksim-light-scout` board `#30`):
   - `src/engine/renderer.js`: PMREM sky IBL prosedural (tanpa shader patch key), kalibrasi `sun.intensity ~ 5.6–6.4`, `hemiLight` hangat, cool sky `fillL`, `exposure 1.12`, bayangan diagonal tegas (`currentSB` lebih rapat).
   - `src/world/building-kit.js`: palet dinding/genting lebih cerah & kontras jendela lebih tajam, lift wall `botAO` `0.62 → 0.80`, **atap limasan/hip overhanging** (`0.50 m` eave + fascia + soffit + bubungan horizontal), cornice/ledge & podium 2-tier komersial.
   - `src/post/tilt-shift.js` & `src/styles/main.css`: bokeh tilt-shift lebih creamy (nonaktif otomatis di `overview`), sedikit boost saturasi/kontras Mode Cerah; perbaiki status tombol preset aktif yang tertinggal 1 shot di HUD screenshot; tambah **awan kumulus miniatur ringan** (2 draw call) + bayangan awan lembut.
   - Perhalus seam samar sisi kiri lereng Baturraden & tambah tekstur kanopi hutan pinus lereng atas (`> 900 m`).
2. **Tahap 4 — Penyempurnaan landmark keadaan sekarang & koridor komersial**: audit ulang 9 landmark Tier A + cek bangunan koridor jalan utama (Mie Gacoan dkk.) dari data Overture, catat jujur yang masih kosong/`UNKNOWN` di `docs/research/`.
3. Perluasan kecamatan berikutnya (ongoing) — **ditunda** sampai keenam wilayah awal benar-benar setara JakSim.
4. Nama proyek final, sementara PurwokertoSim (folder kerja `D:\PurwokertoMiniatur`).

## Keputusan yang sudah diambil

- Cakupan awal enam wilayah di atas, sisanya ongoing.
- Gaya diorama miniatur, dua mode Realism dan Ilustrasi mengikuti JakSim (default `ilustrasi`).
- Bangunan dari kode dan tapak OSM + Overture Maps Foundation (ODbL), foto hanya referensi riset, landmark handcrafted dari kode, logo jadi signage 3D.
- Rules AGENTS.md JakSim dipakai persis, konteks Jakarta diganti Purwokerto.
- Tools mengikuti JakSim: Three.js, Vite, data OSM, Overture Maps, elevasi Copernicus, deploy Vercel.
- Kerja utama di agy, Codex CLI agent kedua, pindah AI lewat file HANDOFF ini.
- 25 Desember 2026: Target akhir **setara JakSim** dikerjakan bertahap 4 tahap; commit bersih & update handoff tiap tahap selesai; jangan perluas wilayah sebelum keenamnya setara JakSim.

## Langkah berikutnya yang persis

1. Jalankan **Tahap 3** pada `src/engine/renderer.js`, `src/world/building-kit.js`, `src/world/clouds-miniature.js` (baru), `src/post/tilt-shift.js`, `src/styles/main.css`, `src/ui/hud.js`, `src/main.js`, dan sedikit tuning seam Baturraden di `src/world/terrain-engine.js`.
2. Verifikasi 5 screenshot `purwokertosim-t3-*.png` dibandingkan langsung dengan `_reference/JakSim/docs/screenshots/`, jalankan `npm run check`, update `08-handoff.md`, commit bersih Tahap 3.
3. Lanjut **Tahap 4** (landmark keadaan sekarang & koridor komersial).

## Aturan memperbarui file ini

1. Setiap agent selesai satu tahap, pindahkan tahap itu ke Sudah selesai, tulis tahap berikutnya di Langkah berikutnya yang persis, dan ubah tanggal diperbarui di frontmatter.
2. Kalau berhenti di tengah tahap, tulis di Sedang dikerjakan: file apa yang disentuh, sudah sampai mana, apa yang belum terverifikasi, perintah terakhir yang dijalankan beserta hasilnya.
3. Keputusan baru dari Paduka Raja masuk ke Keputusan yang sudah diambil, jangan hanya disimpan di ingatan agent.
4. Jangan menghapus riwayat tahap selesai, tambahkan saja.
