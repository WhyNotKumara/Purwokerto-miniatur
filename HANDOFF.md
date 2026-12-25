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
14. **Peningkatan paritas visual JakSim & kepadatan penuh 6 wilayah** (25 Desember 2026, commit `99cb070`).
15. **Tahap 1 — Penggabungan Data OSM + Overture Maps Foundation, Deduplikasi Poligon & Atribusi** (25 Desember 2026, commit `e0fa940`): total bangunan 6 wilayah naik **`85.243` → `115.215` (`+29.972` / `+35,2%` tapak nyata)**, `21` diperkaya, nol duplikasi ID/bespoke leak; atribusi resmi ODbL / CDLA-Permissive-2.0.
16. **Tahap 2 — Kepadatan, Sawah Berpetak, Hutan Kota Emerald, Pinus Rapat & Pejalan Kaki Hidup** (25 Desember 2026, commit `19691f7`): vegetasi melonjak **`14.670` → `39.445` pohon & semak**, sawah berpetak `128×128`, kotak `fillRect` Dukuhwaluh dihapus, **`240` pejalan kaki animasi** + bayangan kontak (2 draw call).
17. **Tahap 3 — Mode Cerah Secerah JakSim (PMREM Sky IBL), Atap Limasan Overhanging, Geometri Fasad 3D, Tilt-Shift & Awan Miniatur** (25 Desember 2026, commit `b255dc2`): procedural PMREM sky IBL, kalibrasi `AgXToneMapping`, palet cerah & kaca reflektif cerulean, atap limasan overhanging berbubungan, cornice band, podium 2-tier komersial, tilt-shift 24% (nonaktif di `overview`), dan 18 awan kumulus miniatur.
18. **Tahap 4 — Harmoni Landmark Tier A, Audit Koridor Komersial (Overture) & Polish Akhir Paritas JakSim** (25 Desember 2026):
    - `src/engine/renderer.js`: kontras bayangan lebih tegas ala JakSim (`hemiLight 0.95 → 0.72`, `rimLight 0.48 → 0.28`).
    - `src/world/clouds-miniature.js`: awan makro lebih fluffy & lembut (`5.8×`, `opacity 0.74`).
    - `src/world/terrain-engine.js` & `src/main.js`: modulasi sawah Banyumas halus melintasi batas timur Dukuhwaluh + feathering tepi batas desa + framing Kampus I UMP lebih fokus.
    - `src/styles/main.css`: `transition: none` pada `.pill-btn` sehingga tombol preset aktif di **seluruh 5 screenshot tepat 100% tanpa lag**.
    - `src/world/landmarks/alun-alun-landmarks.js`: kubah timur hijau beton Masjid Agung Baitussalam dicerahkan (`#2d7a52`); kubah stainless steel barat (`metalness 0.88, roughness 0.16`) & kaca biru Rita SuperMall (`metalness 0.58, roughness 0.2`) sudah memantulkan PMREM sky IBL secara natural.
    - `docs/research/koridor-komersial-purwokerto.md`: audit faktual koridor komersial utama OSM + Overture Maps (`Jl. Dr. Soeparno` +246 / total 736, `Jl. Jend. Soedirman` +480 / total 1.631, `Jl. HR Bunyamin` +161 / total 825, `Jl. Gerilya` +276 / total 1.367, `Jl. Bung Karno` +81 / total 119, Dukuhwaluh +872 / total 3.365) dengan pencatatan jujur `UNKNOWN` untuk merek modern (seperti **Mie Gacoan Jl. Dr. Soeparno No. 99**, Mixue, Starbucks) yang belum memiliki tag nama di OSM maupun Overture.
    - **Verifikasi final lulus penuh**: `npm run check` (`9/9` tes, `audit:perf` OK 14 src / 10 script / 16 file mentah utuh, `audit:geo` OK `115.215` bangunan, `vite build` 3,10 dtk) dan Chrome WebGL2 (`verify-browser.mjs`: `0` page error, `0` console error, 6/6 distrik, `115.215` bangunan, `39.445` pohon/semak, `77` kendaraan, `240` pejalan kaki, 5 screenshot `purwokertosim-t4-*.png` terinspeksi penuh).

## Statistik Akhir Penggabungan OSM + Overture Maps (6 Wilayah)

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

Seluruh 4 tahap paritas JakSim untuk enam wilayah awal v0.1 (`Purwokerto Utara`, `Purwokerto Barat`, `Purwokerto Selatan`, `Purwokerto Timur`, `Dukuhwaluh`, `Baturraden` + `Gunung Slamet`) **selesai, terverifikasi, dan bersih di git**. Menunggu review akhir Paduka Raja sebelum memperluas kecamatan berikutnya.

## Belum dikerjakan

1. Item `UNKNOWN` terverifikasi jujur untuk penyempurnaan lanjutan (opsional): tag nama merek ritel/F&B modern di koridor utama (`Mie Gacoan Jl. Dr. Soeparno No. 99`, `Mixue`, `Starbucks`), foto Street View langsung sisi belakang yang tertutup pada landmark Tier A, dan aset SVG resmi logo `Trans Banyumas` / `UMP` / `Unsoed` / `KAI`.
2. Perluasan kecamatan berikutnya (ongoing, mis. `Sokaraja` termasuk Kampus II UMP, `Karanglewas`, `Sumbang`) — **hanya atas perintah eksplisit Paduka Raja** setelah review 6 wilayah v0.1.
3. Nama proyek final, sementara PurwokertoSim (folder kerja `D:\PurwokertoMiniatur`).

## Keputusan yang sudah diambil

- Cakupan awal enam wilayah di atas, sisanya ongoing.
- Gaya diorama miniatur, dua mode Realism dan Ilustrasi mengikuti JakSim (default `ilustrasi`).
- Bangunan dari kode dan tapak OSM + Overture Maps Foundation (ODbL), foto hanya referensi riset, landmark handcrafted dari kode, logo jadi signage 3D.
- Rules AGENTS.md JakSim dipakai persis, konteks Jakarta diganti Purwokerto.
- Tools mengikuti JakSim: Three.js, Vite, data OSM, Overture Maps, elevasi Copernicus, deploy Vercel.
- Kerja utama di agy, Codex CLI agent kedua, pindah AI lewat file HANDOFF ini.
- 25 Desember 2026: Target akhir **setara JakSim** dikerjakan bertahap 4 tahap; seluruh 4 tahap selesai & di-commit bersih (`e0fa940`, `19691f7`, `b255dc2`, commit Tahap 4).

## Langkah berikutnya yang persis

1. Review 5 screenshot final `purwokertosim-t4-*.png` bersama Paduka Raja (`overview-6wilayah`, `alun-masjid`, `rita-supermall`, `dukuhwaluh-ump`, `baturraden-slamet`).
2. Jika disetujui, mulai perluasan kecamatan berikutnya satu per satu (naikkan versi proyek di file ini) atau sempurnakan item `UNKNOWN` di `docs/research/`.

## Aturan memperbarui file ini

1. Setiap agent selesai satu tahap, pindahkan tahap itu ke Sudah selesai, tulis tahap berikutnya di Langkah berikutnya yang persis, dan ubah tanggal diperbarui di frontmatter.
2. Kalau berhenti di tengah tahap, tulis di Sedang dikerjakan: file apa yang disentuh, sudah sampai mana, apa yang belum terverifikasi, perintah terakhir yang dijalankan beserta hasilnya.
3. Keputusan baru dari Paduka Raja masuk ke Keputusan yang sudah diambil, jangan hanya disimpan di ingatan agent.
4. Jangan menghapus riwayat tahap selesai, tambahkan saja.
