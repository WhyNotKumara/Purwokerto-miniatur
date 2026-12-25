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
12. Fondasi PurwokertoSim versi 0.1 selesai di `D:\PurwokertoMiniatur` (25 Desember 2026, commit `1fbe46d`):
    - Referensi JakSim (MIT) di-clone ke `_reference/JakSim`; `AGENTS.md` dipasang di root dan catatan `00`–`09` disalin ke `docs/`.
    - Batas resmi enam wilayah dari HDX/BPS/Kemendagri (`cod-ab-idn`, CC BY-IGO); data mentah OSM enam wilayah (`187.948` elemen / `112,11 MB`) + titik Gunung Slamet (`node/5963919037`, `3.428 mdpl`) dan GeoTIFF resmi **EU Copernicus DEM GLO-30** (`35,64 MB`) utuh tanpa diubah dengan SHA-256 di `data/raw/manifest.json`.
13. Kawasan percontohan awal **Alun-alun Purwokerto dan sekitarnya** (25 Desember 2026, commit `92d9a7c`): 5 dokumen riset awal `docs/research/`, dataset pilot, kit bangunan & streetscape awal, HUD jam/cuaca & tilt-shift.
14. **Peningkatan paritas visual JakSim & kepadatan penuh 6 wilayah** (25 Desember 2026, commit `99cb070`):
    - **Seluruh `85.243` tapak bangunan OSM unik di 6 wilayah tampil penuh** (batas 10.000/wilayah dihapus; spatial chunk `1.000 m × 1.000 m`, shadow LOD `1.450 m`, muat bertahap ringan RAM 8 GB; `bespoke-shapes.json` memisahkan 12/13 tapak Tier A agar nol duplikasi; `data/raw/` tidak tersentuh).
    - **Variasi warna & tinggi bangunan**, **permukaan tanah & sungai natural**, **vegetasi `14.670` pohon** (broadleaf + 6.500 pinus Baturraden), **pembaruan 7 dokumen riset Tier A (`docs/research/`, 2024–2026)** & pemodelan ulang landmark ke keadaan sekarang (Alun-alun, Masjid Agung Baitussalam, Pendopo Si Panji, Rita SuperMall tanpa Swiss-Belhotel dengan Jl. Pereng terbuka, Menara Teratai, Stasiun Purwokerto, GOR Satria, Kampus I UMP Dukuhwaluh, Lokawisata & Kebun Raya Baturraden).
15. **Tahap 1 — Penggabungan Data OSM + Overture Maps Foundation, Deduplikasi Poligon & Atribusi** (25 Desember 2026):
    - Pembaca GeoParquet HTTP-range murni Node.js v24 (`scripts/lib/geoparquet-range-reader.mjs`, nol install pihak ketiga) membaca rilis publik terbaru **Overture Maps `2026-12-16.0`** (STAC dinamis, partisi `00322` AWS S3 anonim, `14/128` row group cocok bbox `[109.188, -7.482, 109.285, -7.24]`).
    - Sumber mentah tersimpan utuh (tidak diubah) di `data/raw/overture/buildings-banyumas.raw.geojson` (`245.296` fitur, `89,58 MB`, SHA-256 `cb0f601a1bfe…` tercatat di `data/raw/manifest.json`; breakdown sumber: `OpenStreetMap: 172.391`, `Google Open Buildings: 55.647`, `Microsoft ML Buildings: 17.258`).
    - `scripts/compile-world.mjs` ditingkatkan dengan deduplikasi poligon murni JS (spatial grid + Sutherland-Hodgman + ear-clipping fallback, `IoU >= 0.20 || minOverlap >= 0.40 || centroidHit`), pengayaan non-destruktif (tag OSM selalu menang), proteksi landmark Tier A (`BESPOKE_SET` + `bespokeShapes` + AABB Menara Teratai), dan guard jarak jalan/rel/sungai (`infraSegGrid` + `waterPolyGrid`).
    - **Hasil total 6 wilayah naik dari `85.243` → `115.215` bangunan (`+29.972` / `+35,2%` tapak nyata!)**; `21` bangunan OSM diperkaya atributnya dari Overture (mencerminkan kelangkaan tag tinggi/kelas Overture di Banyumas: `height=8, num_floors=62, class=405, names=588` se-bbox 245k); `11.037` artefak sliver/kecil dan `50` tumpang tindih bespoke ditolak bersih.
    - Atribusi resmi **Overture Maps Foundation (Buildings theme: ODbL; GERS/metadata: CDLA-Permissive-2.0)** ditambahkan di `data/raw/manifest.json`, `public/data/world-index.json`, `src/ui/hud.js`, dan `README.md`.
    - Verifikasi lulus penuh: `npm run check` (`9/9` tes, `audit:perf` OK 16 file mentah utuh, `audit:geo` OK `115.215` bangunan tanpa duplikasi ID/bespoke leak, `vite build` 2,99 dtk) dan Chrome WebGL2 (`verify-browser.mjs`: `0` page error, `0` console error, 6/6 distrik, `115.215` bangunan terender, 5 screenshot `purwokertosim-t1-*.png` terinspeksi).

## Statistik Penggabungan OSM + Overture Maps (Tahap 1)

Data mentah OSM, HDX/BPS, Copernicus DEM, dan Overture Maps **tidak diubah**. Jalan dan rute tetap murni dari OSM apa adanya (gang yang tidak ada datanya tidak dikarang).

| Wilayah | Luas (km²) | OSM | Overture Enriched | Overture Added | Total Sesudah Dedup | Kepadatan (/km²) | Ditolak (Bespoke/Infra/Dup) | `landPolys` | Sungai |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: |
| Purwokerto Utara | 9,71 | 15.476 | 16 | +4.602 | **20.078** | 2.067,8 | 0 / 150 / 1 | 131 | 33 |
| Purwokerto Barat | 8,04 | 13.794 | 1 | +5.007 | **18.801** | 2.338,4 | 4 / 221 / 1 | 28 | 24 |
| Purwokerto Selatan | 15,12 | 23.269 | 0 | +6.874 | **30.143** | 1.993,6 | 0 / 201 / 0 | 28 | 12 |
| Purwokerto Timur | 8,27 | 13.294 | 3 | +6.341 | **19.635** | 2.374,2 | 14 / 260 / 2 | 90 | 13 |
| Dukuhwaluh | 1,94 | 2.493 | 0 | +872 | **3.365** | 1.734,5 | 1 / 2 / 0 | **0** | **0** |
| Baturraden | 46,10 | 16.917 | 1 | +6.276 | **23.193** | 503,1 | 31 / 176 / 1 | 104 | 61 |
| **TOTAL** | **89,18** | **85.243** | **21** | **+29.972** | **115.215** | — | **50 / 1.010 / 5** | **381** | **143** |

Catatan kekosongan jujur:
- Dukuhwaluh masih memiliki `landPolys=0` dan `waterways=0` di ekstrak OSM mentah (diperbaiki visual sawah/halaman/hutan di Tahap 2 tanpa mengarang bangunan). Sebagian timur Kampus I UMP (`w1320772638`) berada di batas timur desa Dukuhwaluh.
- ~99,9% tinggi bangunan di 6 wilayah masih estimasi deterministik berbasis tipe & luas tapak karena mayoritas tag `height`/`building:levels` di OSM maupun Overture Banyumas kosong.
- Pencarian nama `Gacoan` di tapak bangunan OSM+Overture saat ini masih 0 kecocokan nama (akan dicek khusus pada Tahap 4 di koridor jalan utama tanpa mengarang bangunan yang tidak ada datanya).

## Sedang dikerjakan

Tahap 1 selesai & terverifikasi. Bersiap masuk **Tahap 2 — Kepadatan, Sawah/Lahan Beragam, Hutan Kota Rapat, & Pejalan Kaki Hidup** mengikuti rencana paritas 4 tahap menuju setara JakSim.

## Belum dikerjakan

1. **Tahap 2 — Kepadatan & permukaan setara JakSim**: sawah berpetak beragam & hilangkan patch kotak polos di Dukuhwaluh foreground (`fillRect`), feathering batas hutan Baturraden (seam vertikal kiri), perlebar variasi halaman/parkir kota, perapat pohon broadleaf kota (`4.200`/kecamatan, `2.200` Dukuhwaluh) dan pinus Baturraden (`12.500`), serta tambah **pejalan kaki (`pejalan kaki`) animasi instanced** di Alun-alun, Jl. Jend. Soedirman, depan Rita SuperMall, dan Kampus UMP.
2. **Tahap 3 — Tekstur & pencahayaan setara JakSim**: PMREM sky IBL + kalibrasi `sun.intensity`/`exposure`/`hemiLight` agar **Mode Cerah secerah referensi JakSim (tidak kusam)**, atap hip/limasan overhanging (bukan kerucut tajam), cornice/ledge & podium 2-tier komersial, kontras jendela lebih tajam, bayangan diagonal tegas, tilt-shift bokeh lebih halus (nonaktif di `overview`), awan miniatur ringan, perbaiki highlight tombol preset aktif HUD & posisi label `Lokawisata Baturraden`.
3. **Tahap 4 — Penyempurnaan landmark keadaan sekarang & koridor komersial**: audit ulang 9 landmark Tier A + cek bangunan koridor jalan utama (Mie Gacoan dkk.) dari data Overture, catat jujur yang masih kosong/`UNKNOWN` di `docs/research/`.
4. Perluasan kecamatan berikutnya (ongoing, mis. Sokaraja termasuk Kampus II UMP, Karanglewas, Sumbang) — **ditunda** sampai keenam wilayah awal benar-benar setara JakSim.
5. Nama proyek final, sementara PurwokertoSim (folder kerja `D:\PurwokertoMiniatur`).

## Keputusan yang sudah diambil

- Cakupan awal enam wilayah di atas, sisanya ongoing.
- Gaya diorama miniatur, dua mode Realism dan Ilustrasi mengikuti JakSim (default `ilustrasi`).
- Bangunan dari kode dan tapak OSM + Overture Maps Foundation (ODbL), foto hanya referensi riset, landmark handcrafted dari kode, logo jadi signage 3D.
- Rules AGENTS.md JakSim dipakai persis, konteks Jakarta diganti Purwokerto.
- Tools mengikuti JakSim: Three.js, Vite, data OSM, Overture Maps, elevasi Copernicus, deploy Vercel.
- Kerja utama di agy, Codex CLI agent kedua, pindah AI lewat file HANDOFF ini.
- Yang tidak disalin dari JakSim: zonasi RDTR DKI, logo brand Jakarta, TransJakarta, KRL, MRT. Penggantinya Trans Banyumas, angkot, kereta Stasiun Purwokerto.
- 25 Desember 2026: Target akhir **setara JakSim** dikerjakan bertahap 4 tahap (Tahap 1 data OSM+Overture, Tahap 2 kepadatan & permukaan & pejalan kaki, Tahap 3 pencahayaan Mode Cerah & fasad geometri 3D, Tahap 4 landmark & koridor komersial); commit bersih & update handoff tiap tahap selesai; jangan perluas wilayah sebelum keenamnya setara JakSim.

## Langkah berikutnya yang persis

1. Jalankan **Tahap 2** berdasarkan resep `jaksim-light-scout` (board `#30`):
   - `src/world/terrain-engine.js`: cerahkan stop elevasi & landuse, feathering `landPolys` hutan Baturraden, generator petak sawah 128×128 beragam, hapus `fillRect` hijau kaku di Dukuhwaluh, artikulasi kavling/halaman kota.
   - `src/world/district-builder.js`: palet hijau emerald/chartreuse cerah, kecilkan sel grid eksklusi pohon `10 m → 4 m`, naikkan target broadleaf (`4.200` kota, `2.200` Dukuhwaluh) & pinus Baturraden (`12.500`).
   - `src/world/pilot-streetscape.js`: tambah `buildPedestrians()` (`~240` pejalan kaki instanced + bayangan kontak, 2 draw call total) di Alun-alun, Jl. Jend. Soedirman, Rita SuperMall, Masjid Baitussalam/Pendopo, dan Kampus I UMP.
2. Verifikasi 5 screenshot `purwokertosim-t2-*.png` + `npm run check`, update `08-handoff.md`, commit bersih Tahap 2.
3. Lanjut **Tahap 3** (Mode Cerah PMREM sky IBL + fasad geometri 3D + atap limasan overhanging + tilt-shift + awan miniatur) lalu **Tahap 4** (landmark + koridor komersial).

## Aturan memperbarui file ini

1. Setiap agent selesai satu tahap, pindahkan tahap itu ke Sudah selesai, tulis tahap berikutnya di Langkah berikutnya yang persis, dan ubah tanggal diperbarui di frontmatter.
2. Kalau berhenti di tengah tahap, tulis di Sedang dikerjakan: file apa yang disentuh, sudah sampai mana, apa yang belum terverifikasi, perintah terakhir yang dijalankan beserta hasilnya.
3. Keputusan baru dari Paduka Raja masuk ke Keputusan yang sudah diambil, jangan hanya disimpan di ingatan agent.
4. Jangan menghapus riwayat tahap selesai, tambahkan saja.
