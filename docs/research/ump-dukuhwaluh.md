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
    - Akses timur terpisah dari gerbang utama: `w658318456` (`z ≈ -1198.5`, `x = 4254.9 → 4185.5`), `w193632716` (`z ≈ -1088.8`, `x = 4253.6 → 4172.0`).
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
- **Gerbang utama Jl. KH Ahmad Dahlan** berada di barat laut. Akses timur terpisah.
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

## Bukti foto primer 2026 / acuan terbatas 2017

Foto primer `bahan/kampus-ump-unsoed/ump-dukuhwaluh/` telah dibaca seluruhnya. `#03` dan `#07` memverifikasi portal biru dua lengkung runcing, tulisan emas `UNIVERSITAS MUHAMMADIYAH PURWOKERTO`, pos satpam, videotron kiri, taman nama dan totem kanan. `#05`, `#06`, dan `#14` memverifikasi Kantor Pusat 3 lantai batu krem, kaca biru, lengkung hitam, atap genteng cokelat, kanopi, taman nama dan paving. `#08` dan `#09` memverifikasi Gedung Serbaguna, kolam bundar, kerb hitam-putih dan menara masjid biru-putih. `#15` dan `#16` memverifikasi Tower, Baedhowi dan lapangan hijau timur. `#17` memverifikasi ornamen kuning, kaca hijau tengah, sayap krem dan kanopi `GEDUNG PROF. BAEDHOWI`.

Foto `#10`–`#13` dan `#18` Mei 2017 hanya digunakan untuk nama dan bentuk dasar. Nama gedung `#13` tetap `UNKNOWN`; warna dan keadaan 2026 Fakultas Teknik, Gedung Q dan Auditorium tidak dipromosikan sebagai bukti 2026 tanpa citra tambahan.

## Pemetaan tapak tahapan 4

- Gerbang utama: portal di XZ `[4127.8, -1357.6]`, pada pasangan jalan masuk `w193632713` dan `w193632714` di utara-barat kampus. Foto satelit `#01` dan dua portal dari sisi luar/dalam `#03`/`#07` mendukung penyelarasan ini. `w658318456` adalah akses timur yang berbeda. Model berada beberapa meter ke dalam persil untuk membuka kedua jalur dan menghindari massa di tepi ekstrak; datum portal sentimeter tetap `UNKNOWN`.
- Masjid: tapak OSM `w211424676`, pusat `[4228.5, -1253.0]`, bentuk 24,2 × 23,9 m.
- Tower: tapak OSM `w863181568`, pusat `[4231.9, -1115.3]`, bentuk 24 × 45 m.
- Bundaran sisi Tower: `w193632679`, pusat kira-kira `[4186, -1093]`.
- Bundaran kolam: `w193632738`, pusat kira-kira `[4182.5, -1259.8]`. Foto `#08`/`#09` menguatkan kolam dan kerb belang di dalam cincin jalan.
- Lapangan hijau Timur: bbox `X=4283..4377, Z=-1248..-1108`. Poligon rumput mengikuti elevasi DEM. Posisi dan sisi terbuka lapangan diperiksa dari foto `#01`, `#02`, `#15`, dan `#16`.
- Auditorium: pusat perkiraan `[4421, -1145]` di timur lapangan, menghadap barat. Foto `#01` menguatkan posisi dan massa atap utama yang terang. Foto `#18` Mei 2017 memberi nama dan bentuk dinding miring, kaca melengkung, serta lengkung tepi atap. Bentuk dan tulisan disederhanakan sebagai geometri 3D. Kegiatan 28 April 2026 menguatkan pemakaian gedung. [International Culinary Festival, April 2026](https://indiebanyumas.com/sukses-ump-gelar-international-culinary-festival-22-negara-unjuk-gigi-di-auditorium-kampus/)

### Penempatan dan batas bukti

- Kantor Pusat menggunakan persil `w863177424` di sisi persil gerbang, dengan massa tiga lantai dan kanopi mengikuti foto `#05`, `#06`, dan `#14` Mei 2026. Gedung Serbaguna memakai `w876309916` di seberang kolam, mengikuti drum kaca dan sayap dari `#08`/`#09`. Penempatan keduanya adalah hasil pencocokan bentuk massa dan hubungan persil di atlas, dengan ukuran komponen fasad sebagai perkiraan. [Identitas Gedung Serbaguna 2026](https://kemahasiswaan.ump.ac.id/)
- Baedhowi memakai `w863181569`, di utara Tower dengan fasad ke timur. Foto `#15`–`#17` dan foto frontal terbit Februari 2024 menguatkan panel lengkung, kaca hijau dan ornamen kuning. `ov_b97fdc9171` membentang persis di atas strip depan yang terbuka pada foto. Pada render, strip itu menjadi pelataran parkir. `ov_84b931fe95` berimpit dengan kolam pada foto `#09`, sehingga digambarkan sebagai bagian kolam. Kedua rekaman Overture masih masuk hitungan inventaris; berkas kompilasi dan data mentah tetap utuh. [Foto frontal Baedhowi, Februari 2024](https://suaramuhammadiyah.id/read/kontes-cerita-digital-dan-video-fibk-ump-raih-4-5-juta-biaya-pembangunan)
- Masjid mengikuti poligon `w211424676` secara persis. Struktur putih berlobi/berbentuk bunga pada citra satelit `#01` tampak bergeser kira-kira 30–40 m terhadap tapak OSM. Registrasi citra dan padanan struktur itu **UNKNOWN**. Dua menara dan kubah utama terlihat dari `#09` dan `#16`. Kolam Serbaguna berada di bundaran terpisah.
- UMP Tower memakai `w863181568`, atap 41,1 m dan puncak mahkota 53,3 m. Foto `#15` dan `#16` serta foto kampus 2023 menguatkan garis vertikal kaca biru, panel abu-abu/putih, dan huruf identitas di dasar. [Foto Tower dari sisi lapangan, 2023](https://ump.ac.id/Berita-2994-UMP.Siap.Sambut.Warga.Muhammadiyah.dan.Aisyiyah.Se-Banyumas.html)
- Lapangan dan Auditorium berada dalam takik di luar poligon Desa Dukuhwaluh pada data kompilasi. Poligon atau tapak OSM untuk keduanya tidak ada di ekstrak lokal. Statusnya **UNKNOWN** untuk cakupan data, dengan objek prosedural yang menyatu sebagai landmark UMP. Data wilayah aktif Dukuhwaluh tetap 3.363 bangunan, 182 segmen jalan/gang, satu alur air dan satu jembatan bertag OSM. Total aktif 92.062 bangunan.
- Review sampel jalan dan geometri menggeser dudukan videotron di sisi kiri gerbang dan memendekkan sayap belakang Serbaguna agar ruas `w193632685` terbuka. Poligon rumput dan median diberi ruang di perpotongan `w661367010`, `w193632716`, `w193632648`, dan `w193632733`. Uji geometri `tests/purwokerto-dukuhwaluh.test.mjs` mengunci titik sampel tersebut.
- Fakultas Teknik dan Sains dicocokkan dengan `w863177436`, tapak besar di barat boulevard dan Tower. Foto atas `#01` Mei 2026 menguatkan letak dan atap, foto `#11` Mei 2017 memberi struktur dasar roster, dan foto resmi 28 Juli 2023 menguatkan fasad terang serta roster. Nama pada signage mengikuti nama fakultas setelah 2018. [Foto resmi Teknik, Juli 2023](https://ump.ac.id/Berita-3097-Aktif.Ikuti.Program.Dikti..Teknik.Sipil.UMP.Borong.Hibah.Penelitian.Hinga.Pengabdian.Masyarakat.html) · [Riwayat nama fakultas](https://baa.ump.ac.id/file/panduan_akademik/SXUxeUVGYUxhNXN4dzVVTWdzaFk2Zz09/Panduan%2520Akademik%2520Fakultas%2520Teknik%2520dan%2520Sains#page=3)
- Tulisan putih `WE ARE UMP` terbaca di bidang atap belakang Serbaguna pada foto `#08` Mei 2026. Hubungan arah pandang kolam, Serbaguna dan masjid menunjuk ke `w879040002` sebagai padanan terbaik. Model memakai huruf timbul mengikuti kemiringan atap; identitas gedung dan dudukan persisnya tetap **UNKNOWN**.

## UNKNOWN tahap 4

- Nama gedung `bahan/.../13-gedung-atap-limasan-parkir-motor-2017.jpg` tetap `UNKNOWN`.
- Sisi belakang dan atap persis gedung kampus yang tidak terlihat dari foto 2026 tetap `UNKNOWN`.
- `Gang Masjid`, jalan internal `Anggrek/Kenanga/Cempaka/Yudhistira` tidak dipetakan pada ekstrak OSM lokal dan tidak dikarang sebagai jalan baru.
- Pemetaan satu-ke-satu bangunan 2017 selain fasad yang terlihat dan tanpa tapak OSM tetap `UNKNOWN`; tidak ada signage penyewa tambahan yang dikarang.
- Gedung Q dan nama gedung `#13` belum punya padanan tapak dan bukti fasad terkini. Foto `#04` Mei 2026 menguatkan fasad dan identitas Gedung Pendaftaran Mahasiswa Baru di sekitar Jl. Nangka, tetapi tapak OSM satu-ke-satu masih `UNKNOWN`. Bangunan-bangunan ini memakai massa generik yang sudah ada. [Brosur PMB 2025/2026](https://pmb.ump.ac.id/assets/files/brosur_pmb_2025_2026.pdf#page=6)
- Warna tepi atap persis, detail panel dan tampak belakang Auditorium saat ini belum terlihat jelas dalam dokumentasi publik 2026. Nama dan operasi terkonfirmasi; ukurannya merupakan pendekatan foto atas.

## Bukti render Tahap 4

- [Gerbang](../screenshots/b5-gerbang-ump.png), [Kantor Pusat](../screenshots/b5-kantor-pusat.png), [Serbaguna dan kolam](../screenshots/b5-serbaguna-kolam.png), [atap WE ARE UMP](../screenshots/b5-atap-we-are-ump.png), dan [hubungan Kantor Pusat–Serbaguna](../screenshots/b5-kantor-serbaguna-kolam.png).
- [Gedung Prof. Baedhowi dari lapangan](../screenshots/b5-gedung-baedhowi.png), [Masjid](../screenshots/b5-masjid-ahmad-dahlan.png), [UMP Tower](../screenshots/b5-ump-tower.png), [masjid dan Tower](../screenshots/b5-masjid-dan-tower.png), [Auditorium dan lapangan](../screenshots/b5-auditorium-lapangan.png), dan [Fakultas Teknik dan Sains](../screenshots/b5-fakultas-teknik-sains.png).
- [Dukuhwaluh dekat](../screenshots/b5-dukuhwaluh-dekat.png), [denah kampus](../screenshots/b5-denah-kampus.png), dan [Dukuhwaluh jauh](../screenshots/b5-dukuhwaluh-jauh.png).

## Koreksi jalan dan orientasi UMP · 27 Desember 2026

- Acuan utama di bahan/kampus-ump-unsoed/ump-dukuhwaluh, seri Mei 2026. Satelit #01 dan #02 memperlihatkan diagonal Senopati–KH Ahmad Dahlan, akses Nangka, arah Gatramas Raya dan posisi simpang terhadap kampus. Street View #03 dari jalan serta #07 dari dalam mengunci portal, bukaan berlapis paving, videotron kiri, taman nama dan totem kanan. #14 dari depan taman mengunci hubungan fasad dan papan nama. Pencarian foto dan satelit 27 Desember 2026 termasuk [Portal Purwokerto, 7 November 2025](https://portalpurwokerto.pikiran-rakyat.com/pendidikan/pr-1159774672/ump-kampus-muhammadiyah-di-purwokerto-tembus-peringkat-qs-asia-2026) tidak memberi citra bertanggal lebih kuat untuk geometri jalan atau lampu.
- Ruas OSM w277183434 bernama Jalan Raya Karangsoka di jaringan ikhtisar. Bagian dari simpang sampai [4241.4, -1458.8] melewati alamat KH Ahmad Dahlan di #03. Render lokal memakai ulang lebar kelas 8,5 m, trotoar, garis bahu putih dan tengah kuning. Sambungan di titik OSM w193632657 (Nangka), w193632713/714 (gerbang), w193632685 (arah Gatramas, nama persis ruas UNKNOWN). Tidak ada gang tambahan. Kedalaman 43 tapak generik disesuaikan saat render agar sisi depan memberi ruang jalan dan trotoar. Batas fisik persil UNKNOWN. Inventaris tetap 3.363.
- Simpang [3910, -1194.5] menyatukan w191344810 Senopati, w178418527 Sunan Bonang, w190006397 Raden Patah dan w277183434 arah UMP. [Bapenda Jateng, kegiatan 16 Juli 2025](https://website.bapenda.jatengprov.go.id/bapenda2025/public/p/2917/rabu%2C_16_juli_2025._kegiatan_sinergitas_pemeriksaan_kelengkapan_berkendara_) mengonfirmasi lokasi kegiatan di simpang. [Kajian historis simpang bersinyal UMP, 2014](https://jurnalnasional.ump.ac.id/index.php/Techno/article/view/69) hanya rujukan nama lengan dan riwayat APILL. Foto terkini dengan posisi kepala lampu terbaca tidak ditemukan. Posisi persis tiang, garis henti, pola cat dan fase UNKNOWN. Empat kepala statis di kiri arus datang memakai posisi standar. Zebra cross, median dan pulau simpang tidak terbukti sehingga tidak ditambah.
- Portal sejajar garis dua akses, pos di tengah. Kantor tetap [4119, -1297], seluruh massa, atap, panel, kanopi, paving dan taman diputar ke -Z. Slamet berada di utara di luar bingkai dekat.
- Bukti Cerah dari [jalan](../screenshots/ump-fix-jalan.png), [simpang](../screenshots/ump-fix-simpang.png), [utara](../screenshots/ump-fix-utara.png), [dalam kampus](../screenshots/ump-fix-dalam.png) dan [Kantor Pusat](../screenshots/ump-fix-pusat.png).

## Revisi Denah & Fasad UMP Kampus I — 28 Desember 2026 (Gelombang 1)

Mengacu foto primer `bahan/kampus-ump-unsoed/ump-dukuhwaluh/` (`#01` satelit Mei 2026, `#08`–`#09`, `#15`–`#17`, `#18` acuan bentuk Auditorium):
- **Blok timur lapangan (`lapangan-timur-ump`, `X=4283..4377, Z=-1248..-1108`):** ditambah marka garis sepak bola putih (garis tepi, tengah, lingkaran tengah, kotak penalti) + dua gawang 3D, jalan lingkar aspal kampus empat sisi (`jalan-lingkar-lapangan-ump`), lapangan merah outdoor + apron parkir di tenggara UMP Tower (`lapangan-merah-ump`, `[4266, -1118]`), dan lapangan olahraga hijau di selatan Auditorium (`lapangan-olahraga-selatan-auditorium`, `[4416, -1096]`).
- **Bangunan akademik pengisi celah timur (di luar poligon desa & tapak OSM lokal, tanpa mengubah jumlah 3.363 bangunan Dukuhwaluh):**
  - `gedung-utara-lapangan-ump` (`[4330, -1268]`, 3 lt dinding krem + atap limasan cokelat gelap di utara lapangan; nama resmi `UNKNOWN`, tanpa signage karangan).
  - `gedung-fibk-selatan-ump` (`[4335, -1080]`, 3 lt kompleks Fakultas Ilmu Budaya dan Komunikasi sesuai label satelit `#01` & foto udara `#16`; rincian fasad & signage tepat `UNKNOWN`).
  - `gedung-timur-utara-ump` (`[4416, -1218]`, sayap L 3 lt di utara Auditorium terlihat pada `#01`; identitas resmi `UNKNOWN`).
- **Penyempurnaan ikon utama:** `gedung-prof-baedhowi` (5 rusuk putih lengkung per sisi, tangga masuk & planter batu-putih bertingkat sesuai `#17`), `landmark-ump-tower` (parapet atap putih melingkar, panel depan arang-gelap utuh membungkus slot kaca biru vertikal & kolom jendela krem; elevasi atap `131,1 m` & mahkota `143,3 m` tetap persis), dan `masjid-ahmad-dahlan-ump` (kubah putih besar `r = 6,8 m` di atas drum oktagonal putih-biru sesuai `#01`/`#16` + atap serambi barat genteng cokelat menghadap kolam bundar `#08`/`#09`).
- **Item tetap `UNKNOWN`:** nama resmi `gedung-utara-lapangan-ump`, `gedung-timur-utara-ump`, dan `gedung-atap-limasan-parkir-motor-2017.jpg` (`#13`), detail fasad belakang/tutup atap 2026 Gedung Q/PMB/FIBK/Auditorium, serta batas persil jalan internal yang tidak ada di ekstrak OSM.

## Revisi Pagar Keliling, Parkir & Koneksi Jalan UMP Kampus I — 28 Desember 2026 (Gelombang 2)

- **Pagar keliling (`pagar-keliling-ump`):** dasar batu, pilar putih bertopi biru UMP, dan teralis besi gelap berlis biru menutup batas timur Auditorium (`x = 4451`), utara (`z = -1279`, celah ≥ 4,8 m selatan `w193632685` dengan bukaan gerbang timur), selatan FIBK (`z = -1063`), tepi barat halaman kampus (celah aman dari `w193632733`, `w661367010`, `w1364485412`, `w803515406`), serta sisi penghubung timur (bukaan `w658318456` dan `w193632716`).
- **Koneksi jalan & parkir bermarka putih:** dua sambungan aspal `koneksi-jalan-ump-selatan` (`w193632716`) dan `koneksi-jalan-ump-tengah` (`w658318456`) menuju jalan lingkar timur lapangan, apron parkir barat Auditorium (`parkir-auditorium-ump`, 16 petak), parkir selatan UMP Tower (`parkir-selatan-tower-ump`, 6 petak), serta `pos-jaga-timur-ump` di celah gerbang utara-timur.
- **Verifikasi:** seluruh 6 titik uji *raycaster* jalan di `tests/purwokerto-dukuhwaluh.test.mjs` tetap bebas hambatan (`0` benturan) dan jumlah bangunan Dukuhwaluh tetap **3.363** (total **92.062**). Detail bahan/warna pagar sisi belakang timur yang tidak terlihat di foto primer tetap **`UNKNOWN`**.
