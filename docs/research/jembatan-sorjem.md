# Riset Part 6 — Jembatan Sorjem di Stasiun Purwokerto (`w190006884`)

Tanggal riset: `2026-12-27`
Wilayah: `Purwokerto Barat` (`Jalan Pemuda`, `[-1250.0, -581.5] → [-1212.9, -598.1]`, `-7.418746, 109.223333`)
Owner modul: `src/world/landmarks/purwokerto-barat-landmarks.js` (`landmark-jembatan-sorjem`, melengkapi dek `buildRiverBridges()` di `src/world/river-channels.js` tanpa duplikasi dek / z-fighting)

---

## 1. Sumber Primer & Identifikasi Lokasi OSM

- **`bahan/stasiun-tugu/03-satelit-stasiun-purwokerto.jpg` (April 2026):** memperlihatkan jembatan jalan beton datar lurus pada `Jl. Pemuda` tepat di atas alur **Kali Banjaran** (`w189808494`, `w=10 m`) di sisi timur Stasiun Purwokerto, dengan 2 lajur aspal gelap, trotoar & parapet beton abu-abu terang di kedua sisi, serta bantaran sungai bervegetasi rapat.
- **`bahan/stasiun-tugu/05-sisi-timur-stasiun-jl-pemuda.jpg` (April 2026):** menunjukkan dinding beton/tanggul di sisi timur mengarah ke `Jl. Kober` (`w188869091`), namun tidak memuat tampak dekat warung maupun sisi bawah jembatan.
- **Perbandingan kandidat OSM:**
  1. **`w190006884` (`Jalan Pemuda`, `secondary`, `lanes=2`, `layer=1`, `bridge=yes`, `sidewalk=both`, panjang `40,64 m`):** berpotongan langsung dengan sungai bertag OSM **`w189808494` (Kali Banjaran)** pada `t ≈ 0,647` (`[-1226.0, -592.2]`) dan sudah masuk `wi.spine.bridges`. **Ini kandidat berbasis bukti terkuat untuk Jembatan Sorjem dan dimodelkan sebagai `landmark-jembatan-sorjem`.**
  2. **`w188869091` (`Jalan Kober`, `tertiary`, `lanes=2`, `layer=1`, `bridge=yes`, `sidewalk=both`, panjang `25,5 m`, `[-1315.1, -546.8] → [-1314.7, -572.3]`):** berjarak dekat `Hall Timur` dan terlihat di satelit `03-satelit-stasiun-purwokerto.jpg` serta latar `05-sisi-timur-stasiun-jl-pemuda.jpg`. Audit OSM lokal (`2026-12-28`) memastikan `w188869091` memiliki **0 perpotongan sungai maupun rel aktif**, tetapi **melintas langsung di atas `Jalan Pemuda` (`w190400092`) pada `t = 0,427` (`[-1314.9, -557.7]`)**. Dimodelkan sebagai **`landmark-jembatan-kober`** dengan parapet luar `±5,08 m` (di luar lebar permukaan `9,8 m`), 3 balok girder beton bawah dek, 2 pasangan lampu jalan, plakat netral `JEMBATAN KOBER`, serta pilar/abutmen hanya di ujung `t = 0,06` dan `t = 0,94` agar `Jl. Pemuda` di tengah bentang tetap bebas. **Nol sungai/rel fiktif yang dikarang di bawah `w188869091`.**
  3. **`w294442461` (`Jalan Kober`, `tertiary`, `bridge=yes`, panjang `5,1 m`, `[-1142.1, -1471.4] → [-1139.7, -1475.9]`):** berada ~`900 m` di utara Stasiun Purwokerto di atas saluran `ditch` `w294442464` (masuk `wi.spine.bridges`, ditangani dek dasar `buildRiverBridges()`). **`w778730746`** (`127 m`, tanpa tag `bridge`) adalah ruas pendekatan selatan `Jalan Kober` dari `w188869091` ke simpang `Jl. Stasiun`.
- **Hasil web search 2022–2026 (`Jembatan Kober` dekat Stasiun Purwokerto):** Inventaris DPU Kabupaten Banyumas mencatat ruas Jalan Kober memuat **Jembatan Kober I** dan **Jembatan Kober II** (tanpa foto dekat publik 2022–2026 yang memastikan warna cat, nomor resmi tiap bentang, maupun tipe struktur bawah dek).
- **Inskripsi historis (sumber teks web `kumparan.com`, `tribunnews.com`):** angka **`17-8-1967`** dicantumkan pada plakat ujung jembatan (`jembatan-sorjem-plaque`). Angka **`+390 M`** sengaja **tidak** dimodelkan sebagai elevasi karena bertentangan dengan elevasi kota Purwokerto (~`75 mdpl`).
- **Arus kendaraan & pejalan kaki di atas jembatan:** menggunakan pipeline bersama `src/world/pilot-streetscape.js` (`bridgeRoads` + `pedRoutes`), sehingga kendaraan lajur kiri dan pejalan kaki di kedua trotoar (`±5,03 m`, `yLift = 0,25 m`) melintasi dek `w190006884`.

---

## 2. Daftar `UNKNOWN` (dilarang mengarang detail tak terlihat)

| Elemen | Status |
| --- | --- |
| Konfirmasi visual akhir dari Paduka Raja: `w190006884` (`Jl. Pemuda × Kali Banjaran`) vs `w188869091` (`Jl. Kober`) | **`UNKNOWN`** (menunggu foto langsung bawah jembatan) |
| Penomoran resmi DPU Banyumas (`Jembatan Kober I` vs `II`) & foto dekat `w188869091` (warna cat, tinggi ruang bebas di atas `Jl. Pemuda`, bentuk railing/lampu eksak) | **`UNKNOWN`** (dimodelkan beton netral + plakat `JEMBATAN KOBER`) |
| Bentuk struktur bawah dek (*girder* vs *arch* vs *box culvert* vs rangka baja; model memakai balok girder beton konservatif tanpa rangka baja karangan) | **`UNKNOWN`** |
| Lebar dek survei eksak, tinggi ruang bebas di atas air/tanah, dan warna cat/pelapukan eksak | **`UNKNOWN`** |
| Desain persis pagar pembatas & posisi eksak plakat `17-8-1967` | **`UNKNOWN`** |
| Posisi, ukuran, dan warna tenda/kios **Warung Nasi Rames Sorjem** (Bu Katem / Bu Darsini, est. ~1955) di bawah jembatan | **`UNKNOWN`** (tidak dimodelkan tanpa foto langsung) |

---

## 3. Sumber Rujukan
- `bahan/stasiun-tugu/00-readme.md`, `03-satelit-stasiun-purwokerto.jpg`, `05-sisi-timur-stasiun-jl-pemuda.jpg` (Apr 2026)
- Atlas OSM lokal: `public/data/districts/purwokerto-barat.json` (`w190006884`, `w189808494`, `w188869091`)
- Teks publik: `kumparan.com`, `tribunnews.com`, `suaramerdeka.com`, `infopurwokerto.com`, `banyumaskab.go.id`
