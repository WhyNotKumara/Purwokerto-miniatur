# Riset Tier A — Kampus I UMP Dukuhwaluh (Universitas Muhammadiyah Purwokerto)

Tanggal riset: `2026-12-25`
Wilayah: `Dukuhwaluh` (Desa Dukuhwaluh, Kec. Kembaran, Kab. Banyumas; koridor **Jl. KH. Ahmad Dahlan**)
Status provenance kompleks: **`verified`** (nama, alamat, koordinat, daftar aset bangunan LLDIKTI VI, tinggi UMP Tower)

> **Catatan cakupan penting (2024–2026):** Jangan mencampuradukkan **Kampus I Dukuhwaluh** dengan **Kampus II Sokaraja/Kembaran** (Jl. Letjen Soepardjo Roestam, *groundbreaking* 3 Jan 2024, rencana *UMP Presiden Tower* / FIKES 13 lantai + RS Pendidikan, target operasional awal 2026; sumber: `kompas.id`, `bhaskara.id`, `viva.co.id`, `detik.com`). Kampus II berada **di luar batas 6 wilayah v0.1** (bukan di Desa Dukuhwaluh).

---

## Tahap 1 — Atlas OSM Lokal & Indeks Dunia (`public/data/world-index.json`, `public/data/districts/dukuhwaluh.json`)

- **Statistik wilayah Dukuhwaluh** (`world-index.json`, `compiledAt: 2026-12-25T10:08:00.615Z`):
  - `kind`: `desa`, `adminLevel`: `8`, `villageCount`: `1`
  - `boundarySource`: HDX/BPS/Kemendagri (`id3302220_kembaran.geojson`, CC BY-IGO)
  - `areaKm2`: **`1,94 km²`**; `centroid`: **`[3786.1, -1548.9]` m**
  - `elevation`: `minM: 75.7`, `maxM: 104.8`, `meanM: 89.6` (Copernicus DEM via Open-Meteo)
  - `counts`: `roads: 181`, `rails: 0`, `waterways: 0`, `landPolys: 0`, **`buildings: 2494`**, `namedPoints: 0`
  - **Gap data penting:** `landPolys: 0` dan `waterways: 0` di `dukuhwaluh.json`—artinya seluruh lahan hijau kampus, halaman tengah, dan ruang terbuka hijau Dukuhwaluh **belum memiliki poligon landuse** di ekstrak OSM lokal dan harus diklasifikasikan secara sadar sesuai `AGENTS.md` Rule 4 (nol lahan tak terklasifikasi).
- **Entri landmark & bangunan bernama terverifikasi di data lokal:**
  - `world-index.json` → `verifiedLandmarks`:
    - **`w1320772638` — `Universitas Muhammadiyah Purwokerto`**: `lon 109.273, lat -7.41313` → proyeksi dunia **`XZ [4256.0, -1212.6]` m**, `elevationM: 90.6 m`, `provenance: verified`.
    - **Catatan batas wilayah:** Batas timur segmen Dukuhwaluh berjalan di sekitar `x ≈ 4238–4253` (sepanjang koridor Jl. KH. Ahmad Dahlan), sehingga titik pusat OSM `w1320772638` (`x = 4256.0`) berada tepat di tepi/sedikit di luar garis batas desa. Pastikan *builder* tidak memotong massa kampus di batas timur Dukuhwaluh.
  - `dukuhwaluh.json` → `buildings`:
    - **`w211424676` — `Masjid UMP`** (`k: "civic"`, `h: 13` estimasi, `cx: 4228.5, cz: -1253.0`): poligon tapak 4 titik `[4222.3, -1268.7] → [4212.8, -1246.5] → [4234.8, -1237.3] → [4244.3, -1259.4]` (~24,2 m × 23,9 m).
  - `dukuhwaluh.json` → jalan akses kampus yang terpetakan:
    - Jalan utama internal ganda arah utara–selatan: `w193632671` & `w193632709` (`service`, lebar `3 m`, `x ≈ 4174–4186`, `z ≈ -1107` s.d. `-1245`).
    - Dua *roundabout* internal: utara `w193632679` (`[4171.7..4200.4, -1078.7..-1107.2]`) dan selatan `w193632738` (`[4166.4..4198.7, -1243.8..-1275.8]`).
    - Akses timur dari koridor Jl. KH. Ahmad Dahlan: `w658318456` (`z ≈ -1198.5`, `x = 4254.9 → 4185.5`), `w193632716` (`z ≈ -1088.8`, `x = 4253.6 → 4172.0`).
    - Akses barat: `w803515406` (`Gang Kampus`, `x = 4073.8 → 4133.6, z ≈ -1203.1`), `w193632657` (`jalan nangka`), `w191344810` (`Jalan Senopati`, `secondary`, lebar `8.5 m`).
- **Koordinat pembanding publik:**
  - `kemendikdasmen.go.id` mencatat koordinat UMP Dukuhwaluh **`-7.412394, 109.271769`** → proyeksi dunia PurwokertoSim **`XZ [4120.2, -1294.4]` m** (sekitar `158 m` barat-utara dari titik `w1320772638`, mengonfirmasi rentang blok kampus di Dukuhwaluh barat Jl. KH. Ahmad Dahlan).

---

## Tahap 2 & 3 — Bukti Publik & Sumber Web (`2026-12-25`)

### Identitas Resmi & Luas Kampus I
- **Nama & Alamat**: Universitas Muhammadiyah Purwokerto (Kampus I / Utama), **Jl. K.H. Ahmad Dahlan, Dukuhwaluh, Kec. Kembaran, Kab. Banyumas, Jawa Tengah 53182** (`ump.ac.id`, `wikipedia.org`).
- **Luas lahan Kampus I Dukuhwaluh**: sekitar **`4,3–5 ha`** (`bhaskara.id`).
- **Lambang & identitas visual resmi** (`ump.ac.id`):
  - Perisai/kelopak segi lima, simbol Persyarikatan Muhammadiyah di tengah, diapit **padi (19 butir)** dan **kapas (12 kuntum)**, tulisan melingkar `UNIVERSITAS MUHAMMADIYAH PURWOKERTO`.
  - Palet warna identitas: **biru** (dominan, kebijaksanaan/kecerdasan) dengan aksen pendukung **kuning** dan **putih**. Tagline institusi: *Islamic Entrepreneur University*.
  - Sesuai `AGENTS.md` Rule 5, logo & papan nama UMP wajib berwujud **emblem pahatan 3D / huruf channel 3D / lightbox resmi berbingkai**, dilarang stiker PNG datar.

### Daftar Bangunan Terverifikasi Kampus I Dukuhwaluh (Dashboard Aset `lldikti6.id`)
| Kode | Nama Gedung Resmi | Lantai | Luas Bangunan (m²) | Tahun | Fungsi / Catatan Arsitektur |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **K** | **UMP Tower K.H. A.R. Fachruddin** | **10** | **10.879** | 2021 (diresmikan 28 Mei 2021) | **Landmark tertinggi Kampus I**: tinggi **`41,1 m`** s.d. *rooftop*, **`53,3 m`** s.d. puncak tower/mahkota (struktur atas **`12,2 m`**). Lantai 10 berisi **Aula Syamsuhadi Irsyad**. Digunakan antara lain untuk perkuliahan modern/FEB & perkantoran. (`ump.ac.id`, `lldikti6.id`, `diktilitbangmuhammadiyah.org`) |
| **A** | **Gedung Ahmad Dahlan (Rektorat)** | **3** | **3.087** | — | Pusat administrasi universitas, ruang Rektor/Wakil Rektor, biro (`ump.ac.id`, `lldikti6.id`). Pendamping: Gedung PMB (2 lt, 305 m²), Garasi (2 lt, 426 m²). |
| **G** | **Auditorium Ukhuwah Islamiyah** | **2** | **6.844** | — | Auditorium utama berkapasitas hingga **2.000 orang** (wisuda, seminar, temu ilmiah). Gaya institusi modern: beton kokoh, dinding kaca besar, pilar penyangga, warna eksterior netral putih/abu-abu terang (`ump.ac.id`, `lldikti6.id`). |
| **G** | K.H. Syamsuri Ridwan (FKIP) | 3 | 2.812 | — | Gedung kuliah FKIP/PGSD, terintegrasi kawasan Gedung G. |
| **M** | **Masjid K.H. Ahmad Dahlan UMP** | **2** | **1.551** | — | Tapak OSM terverifikasi `w211424676`. Arsitektur bernuansa **Timur Tengah** modern dengan **beberapa kubah**, dinding bernuansa terang/Timur Tengah, interior karpet merah, dikelilingi taman dan air mancur (`lldikti6.id`, `anekaresma.com`). |
| **J** | **Ki Bagus Hadi Kusuma** | **6** | **4.593** | 2018 (diresmikan 2017) | Gedung kuliah bertingkat ber-lift (Psikologi, Pertanian, LPPM, LPPI) (`ump.ac.id`, `lldikti6.id`). |
| **R** | **Ir. Djoeanda** | **5** | **7.734** | 2017 | Salah satu massa bangunan terbesar kedua di Kampus I (`lldikti6.id`). |
| **Q** | **Mas Mansoer (Fakultas Kedokteran)** | **4** | **4.135** | 2009 | Kompleks Fakultas Kedokteran (`lldikti6.id`). |
| **F** | Djarwoto Aminoto (Lab Terpadu) | 4 | 3.180 | — | Laboratorium terpadu; pendamping Kasman Sangodimedjo Lab Komputer FKIP (2 lt, 735 m²). |
| **P** | Fakultas Ekonomi & Bisnis | 3 | 1.931 | — | Gedung fakultas (`lldikti6.id`). |
| **O** | H. M. Yunus Anis | 3 | 2.167 | 2003 | Gedung fakultas/akademik (`lldikti6.id`). |
| **D** | Hamka (Perpustakaan UMP) | 3 | 1.412 | — | Perpustakaan pusat (`lldikti6.id`). |
| **E** | Kasman Sangodimedjo (Adm. FKIP) | 3 | 1.625 | — | Administrasi FKIP (`lldikti6.id`). |
| **H** | A.R. Baswedan (Pascasarjana) & K.H. Hisyam (Sastra) | 3 + 3 | 1.437 + 1.443 | — | Kompleks gedung H (`lldikti6.id`). |
| **I** | K.H. Faqih Usman (FAI) | 2 | 1.552 | — | Kuliah FAI (+ adm. 1 lt 176 m², ruang sidang 1 lt 430 m²). |
| **C** | Ahmad Azhar Basyir (Biro Kemahasiswaan) | 3 | 1.176 | — | Biro Kemahasiswaan & Alumni (`lldikti6.id`). |
| **S** | Ahmad Badawi (BSI, UKM, Kantin) | 2 / 3 / 1 | 391 / 902 / 268 | — | Pusat sistem informasi, UKM, dan kantin (`lldikti6.id`). |
| **B** | Klinik UMP, Apotek, UMPMart | 2 / 1 / 1 | 1.367 / 172 / 183 | — | Layanan kesehatan & ritel kampus (`lldikti6.id`). |
| — | Kuliah Teknik Mesin (K), Banyumas Institut (K), Lab CBT, TK UMP | 1 | 762 / 221 / 161 / 347 | — | Bangunan penunjang 1 lantai (`lldikti6.id`). |

### Karakter Arsitektur & Signage (yang Terverifikasi)
- **UMP Tower K.H. A.R. Fachruddin**: massa vertikal 10 lantai (`41,1 m` *rooftop*, `53,3 m` puncak), fasad kontemporer dengan kombinasi panel komposit & kaca, **biru/hijau/putih** sebagai nuansa kampus hijau modern (`ump.ac.id`).
- **Gerbang utama Jl. KH. Ahmad Dahlan**: akses sentral Kampus I dari sisi timur (terhubung dengan `w658318456` / `w193632716`), dilengkapi papan nama resmi identitas universitas (`ump.ac.id`).
- **Koridor sekitar**: area semi-urban dengan kepadatan tinggi kos mahasiswa, warung, dan ruko di sepanjang Jl. KH. Ahmad Dahlan, Jalan Senopati, dan Jalan Nangka (`06-wilayah-purwokerto-dukuhwaluh-baturraden.md`, `dukuhwaluh.json`).

---

## Ringkasan Cetak Biru 3D (Berbasis Bukti)
1. **Massa utama vertikal**: **UMP Tower A.R. Fachruddin (Gedung K)** pada **`41,1 m` *rooftop*** + struktur puncak/mahkota **`12,2 m`** (total **`53,3 m`**). Kaca fasad wajib menjorok ≥ `0,45 m`.
2. **Klaster inti sekitar Masjid (`w211424676`, `XZ [4228.5, -1253.0]`)**: bangun **Masjid K.H. Ahmad Dahlan** 2 lantai tepat di tapak `w211424676` dengan taman & air mancur di depannya; bangun **Auditorium Ukhuwah Islamiyah** (2 lt skala besar ~6.844 m²), **Gedung Rektorat Ahmad Dahlan** (3 lt ~3.087 m²), **Ir. Djoeanda** (5 lt), **Ki Bagus Hadi Kusuma** (6 lt), dan **Mas Mansoer** (4 lt) **setelah** pencocokan poligon foto satelit/OSM per gedung.
3. **Sirkulasi & hijau**: pertahankan dua bundaran internal (`w193632679`, `w193632738`) dan bulevar kembar N–S (`w193632671`/`w193632709`), serta klasifikasikan lahan terbuka Dukuhwaluh menjadi halaman kampus, taman/air mancur, dan pohon tiga lapis (menutup gap `landPolys: 0`).
4. **Signage**: huruf channel 3D + emblem pahatan 3D logo resmi UMP pada gerbang utama Jl. KH. Ahmad Dahlan & mahkota/fasad UMP Tower (tanpa PNG datar).

---

## Bagian `UNKNOWN` (Wajib Verifikasi Foto Satelit / Street View Sebelum Finalisasi Geometri)
- **UNKNOWN**: **Koordinat eksak dan pemetaan 1-ke-1 ke poligon OSM** untuk masing-masing gedung Kampus I selain Masjid UMP (`w211424676`) — termasuk letak pasti UMP Tower A.R. Fachruddin, Gedung Rektorat Ahmad Dahlan, Auditorium Ukhuwah Islamiyah, Gedung J, R, Q, P, O, F, E, D, C, H, I, S, dan B.
- **UNKNOWN**: **Profil bentuk dan material mahkota puncak `12,2 m`** (antara `41,1 m` rooftop s.d. `53,3 m` puncak) pada UMP Tower A.R. Fachruddin, komposisi warna eksak (kode hex biru/hijau/putih/abu-abu) & pola ACP/kisi fasad keempat sisi (terutama belakang & atap).
- **UNKNOWN**: **Jumlah eksak kubah, warna eksak kubah, jumlah & posisi menara** pada Masjid K.H. Ahmad Dahlan UMP (sumber teks menyebut "kubah-kubah" bergaya Timur Tengah, belum terverifikasi hitungan & dimensi pastinya dari foto semua sisi).
- **UNKNOWN**: **Bentuk atap (limasan/pelana/datar)**, warna cat eksak, serta posisi fasad & halaman dalam pada Gedung Rektorat Ahmad Dahlan, Auditorium Ukhuwah Islamiyah, dan seluruh gedung fakultas (`C`–`S`).
- **UNKNOWN**: **Desain arsitektur eksak gerbang utama** Jl. KH. Ahmad Dahlan (jumlah kolom, tinggi portal, bentang, pos jaga, *drop-off*, warna material, dan penempatan persis huruf 3D/logo UMP).
- **UNKNOWN**: **Auditorium A.K. Anshori** — belum tercantum sebagai baris terpisah di daftar aset `lldikti6.id` yang diambil; jumlah lantai, luas, dan letak eksaknya perlu verifikasi foto/peta kampus resmi.
- **UNKNOWN**: Poligon batas persil resmi kampus & `landuse=university` (serta area hijau Dukuhwaluh di luar kampus) belum tersedia di `dukuhwaluh.json` (`landPolys: 0`).

## Audit tapak dan signage 25 Desember 2026

Kampus I tetap berada di Dukuhwaluh. Citra Esri World Imagery menunjukkan atap menara putih, bayangan tinggi, dan Gedung Prof. Baedhowi berurutan di sisi barat lapangan. Foto udara terbit November 2025 menunjukkan pasangan bangunan yang sama. Posisi dasar menara cocok dengan tapak OSM w863181568 dengan bentang sekitar 24 × 45 m dan pusat XZ [4232, −1115]. Overture GERS 12d2eec8-5175-4b20-bc9f-9d0dda592414 memakai geometri OSM untuk tapak ini. Orientasi muka panjang ke arah timur menghadap lapangan. Ukuran pembanding dalam makalah UMP 2023 adalah 22 × 43,5 m. Perbedaan acuan pengukuran tinggi publik (53,3 m sampai mahkota dan 55,27 m pada laporan teknik) tetap dicatat. Model memakai 41,1 m pada atap dan 53,3 m pada puncak mahkota.

Foto 2025 memperlihatkan panel abu-abu tua, bidang putih, pita jendela biru, dua baris huruf emas UMP TOWER dan A.R. FACHRUDDIN di lantai dasar, serta mahkota bulan sabit emas. Huruf dan mahkota dibuat sebagai geometri. Lambang kelembagaan UMP terverifikasi dari pedoman universitas. Foto terbit November 2024 memperlihatkan lambang pada tiang tengah gerbang berlengkung ganda. Dudukan lambang pada fasad menara dan titik persis gerbang pada atlas tetap **UNKNOWN**, sehingga portal dan emblem perkiraan lama dikeluarkan. Massa perkiraan auditorium dan rektorat sebelumnya dikembalikan ke tapak umum. Tanggal akuisisi citra Esri dan detail di sisi belakang menara **UNKNOWN**.

- [OSM w863181568](https://www.openstreetmap.org/way/863181568)
- [Citra Esri World Imagery](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer)
- [Foto oblique Kampus I, November 2025](https://portalpurwokerto.pikiran-rakyat.com/pendidikan/pr-1159774672/ump-kampus-muhammadiyah-di-purwokerto-tembus-peringkat-qs-asia-2026)
- [Makalah UMP dengan gambar fasad dan dimensi, 2023](https://doi.org/10.30595/pspfs.v6i.859)
- [Operasi UMP Tower, September 2026](https://rri.co.id/purwokerto/regional/2702765/94-mahasiswa-ump-masuki-tahap-praktik-profesi-bidan)
- [Identitas lambang resmi UMP](https://ump.ac.id/profil-4-Makna.Logo.UMP.html)
- [Foto lambang pada tiang tengah gerbang, terbit November 2024](https://cilacap.pikiran-rakyat.com/jawa-tengah/pr-2398761684/mau-kuliah-di-ump-cek-daftar-fakultas-dan-program-studinya-di-sini)
