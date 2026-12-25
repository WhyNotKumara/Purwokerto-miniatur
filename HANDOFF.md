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
16. **Tahap 2 — Kepadatan, Sawah Berpetak, Hutan Kota Emerald, Pinus Rapat & Pejalan Kaki Hidup** (25 Desember 2026, commit `19691f7`): vegetasi melonjak **`14.670` → `39.445` pohon & semak** (`SphereGeometry` low-poly ramah RAM 8 GB), sawah berpetak `128×128`, kotak `fillRect` Dukuhwaluh dihapus, **`240` pejalan kaki animasi** + bayangan kontak (2 draw call).
17. **Tahap 3 — Mode Cerah Secerah JakSim (PMREM Sky IBL), Atap Limasan Overhanging, Geometri Fasad 3D, Tilt-Shift & Awan Miniatur** (25 Desember 2026):
    - `src/engine/renderer.js`: **procedural PMREM sky IBL** (0 shader patch key!), `sunLight.intensity` dikalibrasi untuk `AgXToneMapping` (`5.6` ilustrasi / `6.4` realism), `hemiLight` hangat (`0x7d6d56`), cool cerulean `fillL` berlawanan matahari, `exposure 1.12`, langit Cerah `#b8daf5`, fog diperjauh (`6500..62000`), bayangan lebih rapat (`currentSB 260..1100`, `normalBias 0.14`). **Warna kusam hilang total!**
    - `src/world/building-kit.js`: palet dinding/genting cerah + dukungan warna Overture opsional (`fc`/`rc`), kaca jendela cerulean-navy reflektif ber-glint diagonal (`wallCommMat.roughness 0.48`), wall `botAO 0.62 → 0.80`, **atap limasan/hip overhanging** (`0.48 m` eave + fascia rim + bubungan horizontal untuk tapak 4 sudut persegi panjang; quad `-Y` soffit tersembunyi dipangkas demi iGPU RAM 8 GB), **3D cornice bands** & **podium 2-tier komersial**, rumput Alun-alun emerald cerah (`#529b34`).
    - `src/world/clouds-miniature.js`: **18 awan kumulus miniatur ringan** + bayangan tanah lembut (2 draw call total, deterministik, bergerak mengikuti angin).
    - `src/post/tilt-shift.js` & `src/styles/main.css`: bokeh tilt-shift 24% lebih creamy (nonaktif otomatis di `overview` agar Gunung Slamet tajam!), boost halus `.cerah-ilus` (`saturate(1.07) contrast(1.03)`).
    - `src/world/terrain-engine.js`: feathering hutan Baturraden diperhalus (`alpha 0.42`, `shadowBlur 22`), grain kanopi pinus lereng atas, dan modulasi sawah Banyumas halus di timur batas Dukuhwaluh (tanpa mengarang bangunan).
    - Verifikasi lulus penuh: `npm run check` (`9/9` tes, `audit:perf` OK 14 src / 16 file mentah utuh, `audit:geo` OK `115.215` bangunan, `vite build` lulus) dan Chrome WebGL2 (`verify-browser.mjs`: `0` page error, `0` console error, 6/6 distrik, `115.215` bangunan, `39.445` pohon/semak, `77` kendaraan, `240` pejalan kaki, 5 screenshot `purwokertosim-t3-*.png` dibandingkan langsung dengan `monas-istiqlal-katedral.jpg`).

## Catatan perbandingan jujur Tahap 3 vs JakSim

Sudah sangat dekat dengan `monas-istiqlal-katedral.jpg` (terutama `purwokertosim-t3-alun-masjid.png` dan `purwokertosim-t3-rita-supermall.png` — warna kusam hilang total, atap limasan overhanging tajam, Jl. Pereng terbuka, jendela reflektif terbaca jelas). Catatan mikro tersisa untuk **Tahap 4**:
1. Kontras bayangan JakSim sedikit lebih dalam/dramatis (turunkan sedikit `hemiLight` & `rimLight` agar bayangan bangunan makin tegas).
2. Awan miniatur di mode makro `overview` terlihat agak kecil/titik (besarkan skala makro sedikit + lebih tipis).
3. Batas timur desa Dukuhwaluh di foreground `dukuhwaluh-ump.png` menampilkan bidang abu-hijau tipis di luar batas desa (perketat framing kamera UMP / padukan tepi sawah).
4. Pencarian nama `Gacoan` di OSM+Overture masih 0 kecocokan nama — akan diperiksa pada Tahap 4 di koridor jalan utama tanpa mengarang bangunan.

## Statistik Penggabungan OSM + Overture Maps (Tahap 1)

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

Tahap 3 selesai & terverifikasi. Bersiap masuk **Tahap 4 — Audit & Penyempurnaan Akhir Landmark Tier A, Koridor Komersial (Overture), dan Polish Bayangan/Awan**.

## Belum dikerjakan

1. **Tahap 4 — Landmark akurat keadaan sekarang & koridor komersial**:
   - Audit ulang 9 landmark Tier A (Alun-alun, Masjid Agung Baitussalam, Pendopo Si Panji, Rita SuperMall + Jl. Pereng, Menara Teratai, Stasiun Purwokerto, GOR Satria, Kampus I UMP Dukuhwaluh, Lokawisata & Kebun Raya Baturraden) & Gunung Slamet silhouette.
   - Verifikasi koridor komersial jalan utama (Mie Gacoan dkk.) dari Overture Maps, catat jujur setiap kekosongan/`UNKNOWN` di `docs/research/`.
   - Polish mikro: kontras bayangan lebih tegas (`hemiLight`/`rimLight`), skala awan makro lebih fluffy, framing Dukuhwaluh, dan matikan CSS transition `.pill-btn` saat snapshot agar highlight aktif HUD selalu instan.
2. Perluasan kecamatan berikutnya (ongoing) — **ditunda** sampai keenam wilayah awal disetujui setara JakSim.
3. Nama proyek final, sementara PurwokertoSim (folder kerja `D:\PurwokertoMiniatur`).

## Keputusan yang sudah diambil

- Cakupan awal enam wilayah di atas, sisanya ongoing.
- Gaya diorama miniatur, dua mode Realism dan Ilustrasi mengikuti JakSim (default `ilustrasi`).
- Bangunan dari kode dan tapak OSM + Overture Maps Foundation (ODbL), foto hanya referensi riset, landmark handcrafted dari kode, logo jadi signage 3D.
- Rules AGENTS.md JakSim dipakai persis, konteks Jakarta diganti Purwokerto.
- Tools mengikuti JakSim: Three.js, Vite, data OSM, Overture Maps, elevasi Copernicus, deploy Vercel.
- Kerja utama di agy, Codex CLI agent kedua, pindah AI lewat file HANDOFF ini.
- 25 Desember 2026: Target akhir **setara JakSim** dikerjakan bertahap 4 tahap; commit bersih & update handoff tiap tahap selesai; jangan perluas wilayah sebelum keenamnya setara JakSim.

## Langkah berikutnya yang persis

1. Jalankan **Tahap 4** (audit 9 landmark Tier A + koridor komersial Overture + polish bayangan/awan/framing Dukuhwaluh + catat jujur `UNKNOWN`/gap di `docs/research/`).
2. Verifikasi 5 screenshot `purwokertosim-t4-*.png` vs `_reference/JakSim/docs/screenshots/`, `npm run check`, update `08-handoff.md`, commit bersih Tahap 4.

## Aturan memperbarui file ini

1. Setiap agent selesai satu tahap, pindahkan tahap itu ke Sudah selesai, tulis tahap berikutnya di Langkah berikutnya yang persis, dan ubah tanggal diperbarui di frontmatter.
2. Kalau berhenti di tengah tahap, tulis di Sedang dikerjakan: file apa yang disentuh, sudah sampai mana, apa yang belum terverifikasi, perintah terakhir yang dijalankan beserta hasilnya.
3. Keputusan baru dari Paduka Raja masuk ke Keputusan yang sudah diambil, jangan hanya disimpan di ingatan agent.
4. Jangan menghapus riwayat tahap selesai, tambahkan saja.
