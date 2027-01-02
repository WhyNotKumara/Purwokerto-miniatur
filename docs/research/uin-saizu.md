# Riset Part 4 — UIN Prof. K.H. Saifuddin Zuhri (UIN Saizu Purwokerto, Kampus 1)

Tanggal riset: `2026-12-27`
Wilayah: `Purwokerto Utara` (`Jl. Jenderal Ahmad Yani No. 40A`, Karanganjing, Purwanegara, Banyumas 53126; ~`-7.4106, 109.2313`, proyeksi atlas `[-347.1, -1492.7]`)
Owner modul: `src/world/landmarks/outer-landmarks.js` (`buildUinSaizuPurwokerto`, `UIN_SAIZU_UPGRADED_IDS`)
Catatan: Belum ada folder `bahan/` untuk UIN Saizu; tidak ada tekstur foto atau signage PNG datar. Seluruh detail yang belum terbukti foto maupun tag OSM ditandai **`UNKNOWN`**.

---

## 1. Pemisahan Kampus 1 Purwokerto vs Kampus 2 Purbalingga (2024–2026)

| Unit | Kampus | Masuk v0.1? | Bukti |
| --- | --- | --- | --- |
| Gedung Rektorat (Biro AUPK/AAKK) | **Kampus 1 Purwokerto** | Ya | `uinsaizu.ac.id` |
| **Masjid Darunnajah** *(bukan Al-Ikhlas)* | **Kampus 1 Purwokerto** | Ya | `uinsaizu.ac.id`, `ump.ac.id` |
| Auditorium Utama | **Kampus 1 Purwokerto** | Ya | `uinsaizu.ac.id`, `spektroom.co.id` |
| **UPT Perpustakaan (4 lantai, Museum Penginyongan)** | **Kampus 1 Purwokerto** | Ya | `uinsaizu.ac.id` |
| Gedung Student Center | **Kampus 1 Purwokerto** | Ya | `uinsaizu.ac.id` |
| FTIK, FASYA, FEBI, FUAH, Pascasarjana (S2/S3) | **Kampus 1 Purwokerto** | Ya | `uinsaizu.ac.id` |
| **Fakultas Dakwah** (pindah Sept 2024) | Kampus 2 Purbalingga (Jl. MT Haryono, Karangsentul) | **Tidak** (di luar cakupan v0.1) | `uinsaizu.ac.id` |
| **Fakultas Saintek** | Kampus 2 Purbalingga | **Tidak** (di luar cakupan v0.1) | `uinsaizu.ac.id` |

---

## 2. Pemetaan Konservatif terhadap Atlas OSM Lokal (`purwokerto-utara.json`)

**Celah tagging OSM:** Zero tag `name`, `amenity=university`, `UIN`, `Saizu`, maupun `Darunnajah` pada data OSM mentah di sekitar `[-347.1, -1492.7]`. Pemodelan memakai poligon nyata yang sudah ada (`extrudePolygonMesh`, nol AABB overhang, nol pemotongan data):

- **Akses gerbang:** `w1247544515` (`service`, bercabang timur dari `Jl. Jenderal Ahmad Yani` `w190210958`). Gerbang hijau-putih `gerbang-uin-saizu` melintang di `t=12 m` dan papan batu `uin-saizu-nameplate` berada di pulau rumput antara `w1247544515` dan `w211568655`.
- **`w903201648`** (`1.224 m²`, `[-354.6, -1516.2]`, menghadap Jl. A. Yani): dimodelkan sebagai massa depan institusional / jangkar Rektorat (`REKTORAT UIN SAIZU`).
- **`w850898782`** (`979 m²`, `[-300.1, -1475.4]`): dimodelkan dengan tinggi 4 lantai (~`14,4 m`) mengacu fakta terverifikasi UPT Perpustakaan 4 lantai.
- **`w851169988`** (`956 m²`), **`w870957478`** (`1.225 m²`), **`w944496543`** (`970 m²`): massa akademik hijau/putih/krem kohesif **tanpa papan nama fakultas karangan**.
- **`w211665653`** (`762 m²`, `31 × 30 m` hampir bujur sangkar di bagian dalam utara): kandidat tapak **Masjid Darunnajah** dengan kubah hijau dan menara putih ramping.

---

## 3. Daftar `UNKNOWN` (wajib diverifikasi foto/Street View sebelum detailing lanjut)

| Elemen | Status |
| --- | --- |
| Pemetaan pasti tiap tapak OSM ke nama gedung (Rektorat, Auditorium, Perpustakaan, Student Center, FTIK, FASYA, FEBI, FUAH, Pascasarjana, Masjid Darunnajah) | **`UNKNOWN`** (zero OSM name tags) |
| Bentuk & warna eksak gerbang utama, totem/huruf 3D, dan posisi tiang/palang | **`UNKNOWN`** |
| Jumlah lantai pasti setiap gedung selain UPT Perpustakaan (4 lantai) | **`UNKNOWN`** |
| Warna cat dinding/atap eksak 2026 tiap gedung (model memakai palet institusional hijau-putih-krem konservatif) | **`UNKNOWN`** |
| Bentuk/warna kubah & letak eksak menara Masjid Darunnajah | **`UNKNOWN`** |
| Fasad samping, belakang, dan tata ruang halaman dalam | **`UNKNOWN`** |

---

## 4. Sumber Rujukan
- `https://uinsaizu.ac.id` (profil kampus 1 & 2, fakultas, UPT Perpustakaan 4 lantai, Masjid Darunnajah, Student Center, diakses `2026-12-27`)
- `wikipedia.org` (UIN Prof. K.H. Saifuddin Zuhri Purwokerto)
- `spektroom.co.id` (rencana Auditorium Utama)
- `ump.ac.id` (penyebutan Masjid Darunnajah UIN Saizu)
- Atlas OSM lokal: `public/data/districts/purwokerto-utara.json` (`w190210958`, `w1247544515`, `w211568655`, `w903201648`, `w850898782`, `w851169988`, `w870957478`, `w944496543`, `w211665653`)

## Pembaruan Kompleks 1-Persil (28 Desember 2026 — Pagar Keliling, Pos Jaga, Parkir & Kanopi Buku Perpustakaan)

Melengkapi blok Kampus 1 UIN Saizu Purwokerto (`Jl. Jenderal Ahmad Yani No. 40A`) agar utuh sebagai 1 kompleks kampus berpagar tanpa mengubah poligon OSM maupun inventaris **92.062** bangunan:
- **Pagar keliling (`uin-saizu-perimeter-fence`):** tembok dasar krem, teralis besi gelap berlis hijau, serta pilar putih bertopi hijau di sepanjang muka Jl. A. Yani (mundur ≥ 8,2 m dari sumbu `w190210958`), batas selatan (`w726047184`), timur (menghindari `w726047185`, `w211568633`, `w726047186`), dan utara/barat koridor akademik–Masjid Darunnajah (menghindari `w211665628` dan rumah warga).
- **Pos jaga (`uin-saizu-guardhouse`):** pos satpam krem-hijau di sisi selatan gerbang utama `gerbang-uin-saizu` (`w1247544515`).
- **Kanopi buku terbuka UPT Perpustakaan (`uin-saizu-perpustakaan-canopy`):** portiko beratap dua sayap miring putih-hijau pada sisi barat `w850898782` (merujuk ciri khas kanopi buku terbuka pada dokumentasi resmi/video profil 2024–2026) beserta papan huruf 3D `PERPUSTAKAAN UIN SAIZU`.
- **Halaman dalam & parkir (`uin-saizu-courtyard-plaza`):** parkir bermarka putih (`parkir-rektorat-uin`), taman rumput tengah (`taman-tengah-uin`), pelataran Perpustakaan (`pelataran-perpustakaan-uin`), pelataran Masjid Darunnajah (`pelataran-masjid-darunnajah`), jalur pejalan kaki (`jalur-utama-uin-saizu`, `jalur-akademik-uin-saizu` bebas dari `w211657005`), serta pohon peneduh deterministik.
- **Verifikasi:** `0` benturan *at-grade* jalan OSM di `tests/purwokerto-utara.test.mjs`. Pemetaan pasti per fakultas selain Rektorat/Perpustakaan 4 lt/Masjid Darunnajah, warna cat tepat 2026 tiap sisi belakang, dan bentuk/warna kubah tetap **`UNKNOWN`**.
