# Riset Tier A — GOR Satria Purwokerto (Kompleks Gelanggang Olahraga Satria)

- **Tanggal riset & pembaruan**: `2026-12-25` (pembaruan penuh riset visual/arsitektural kondisi 2022–2026, prioritas 2024–2026)
- **Wilayah**: `Purwokerto Timur` (Jl. Prof. Dr. Suharso, Kelurahan Purwokerto Lor / Mangunjaya) — **Bagian 1 v0.1**
- **Status folder referensi foto `D:\PurwokertoMiniatur\bahan`**: **Belum ada folder foto lokal** untuk Bagian 1 / GOR Satria; seluruh riset memakai web search publikasi & dokumentasi visual **2022–2026** + ekstrak OSM/Overture lokal. Foto/referensi visual hanya sebagai **acuan mata** (dilarang dijadikan tekstur maupun aset distribusi).
- **Provenance**: `verified` pada tapak OSM, koordinat GPS, dan fakta renovasi/arsitektur yang dikutip dari sumber 2022–2026; seluruh sisi, warna eksak, dimensi atap, dan signage yang belum memiliki bukti foto langsung ditandai **`UNKNOWN`** (menebak dilarang).
- **Pengecualian merek dagang (`AGENTS.md` §5)**: Merek **Gacoan** dan **Dikichi** dikecualikan — **tidak** direncanakan maupun dibuat signage-nya di sekitar koridor GOR Satria / Jl. Prof. Dr. Suharso / Jl. Dr. Soeparno.

---

## 1. Atlas OSM Lokal & Audit Tapak Kompleks GOR Satria

Sumber: `data/raw/osm/purwokerto-timur.raw.json` & kompilasi `public/data/districts/purwokerto-timur.json` (audit `@pwt-timur-data` #15). Luas keseluruhan kompleks Gelanggang Olahraga (GOR) Satria sekitar **±12 hektare** (`ums.ac.id`, `scribd.com`, `banyumaskab.go.id`).

| Elemen / Tapak OSM | Way ID | Koordinat XZ / Geografis | Dimensi / Luas | Status Identitas & Provenance |
| --- | --- | --- | --- | --- |
| **Stadion Gelora Satria** (`Satria Stadium`) | `w194870438` | `[1792.8, -900.0]` m (`-7.41598, 109.25075`) | `148,9 × 204,9 m` (`24.365 m²`) | `verified` (`leisure=stadium`, `designation=Gelanggang Olahraga Satria`) — saat ini bespoke di `alun-alun-landmarks.js` |
| **Gedung Sasana Krida Raga (SKR) Satria** | `w850612421` | Pusat poligon `[1732.1, -1085.7]` m (barat-laut stadion); GPS Google Maps `H7P2+73C` = `-7.4143038, 109.2501403` → XZ `[1725.5, -1086.6]` m (selisih `6,6 m` dari pusat tapak) | `88,4 × 65,7 m` (`4.582 m²`) | `verified` via kecocokan GPS Plus Code `H7P2+73C` (`toponavi.com`, `trip.com`, `maptons.com`); di OSM masih `building=yes` tanpa nama (saat ini dirender `residential` generik) |
| Bangunan indoor kompleks GOR (barat stadion) | `w190029792` | `[1658.2, -862.8]` m | `54,2 × 63,8 m` (`2.796 m²`) | **`UNKNOWN`** — di OSM `building=yes` tanpa nama (kandidat hall olahraga indoor / gedung serbaguna / hall beladiri; wajib verifikasi foto langsung sebelum diberi nama/signage) |
| Bangunan kompleks GOR (tenggara stadion) | `w190030104` | `[1874.5, -808.9]` m | `36,7 × 67,9 m` (`1.281 m²`) | **`UNKNOWN`** — di OSM `building=yes` tanpa nama |
| Bangunan kompleks GOR (barat-barat laut stadion) | `w190029222` | `[1666.0, -979.7]` m | `29,2 × 29,2 m` (`652 m²`) | **`UNKNOWN`** — di OSM `building=yes` tanpa nama |
| **Satria Beach Volleyball Arena** | `w190867771` | Sekitar stadion | `1.531 m²` | `verified` (poligon OSM `landPoly`) |
| **Lapangan Tenis GOR Satria (2 unit)** | `w190867769`, `w190867773` | Kompleks GOR Satria | Tapak OSM | `verified` (fasilitas olahraga outdoor OSM) |
| **Taman / Ruang Hijau GOR Satria (3 poligon)** | `w190029934`, `w191323682`, `w194911687` | Sekitar kompleks GOR Satria | 3 poligon `park` OSM | `verified` (ruang terbuka hijau / area jogging & pepohonan rindang) |
| **Satria Dirt Track** | `w190866526` | Perbatasan kompleks | `highway=cycleway` | `verified` di OSM mentah (catatan: titik tengah way jatuh di luar batas kelurahan Purwokerto Timur sehingga tidak masuk `pt.roads`) |
| **Kantor PDAM Banyumas** (sebelah GOR, Jl. Suharso) | `w190138730` | Koridor Jl. Prof. Dr. Suharso | `1.152 m²` | `verified` (OSM bernama) |
| **Kantor PT Taspen** (sebelah GOR, Jl. Suharso) | `w190138728` | Koridor Jl. Prof. Dr. Suharso | `1.118 m²` | `verified` (OSM bernama) |

---

## 2. Tabel Bukti Visual & Referensi 2022–2026 (Semua Sisi, Belakang, & Atap)

> **Catatan keterbatasan alat riset**: Web search menghasilkan ringkasan terverifikasi beserta domain rujukan artikel/dokumen publik 2022–2026 (tautan mentah alat berupa *grounding redirect*, bukan URL kanonik langsung, sehingga hanya domain outlet serta URL kanonik OSM/DPU yang terverifikasi dicantumkan), dan tidak membuka berkas foto resolusi penuh ataupun ubin Google Street View secara langsung. Oleh karena itu, hanya ciri visual yang secara eksplisit dinyatakan dalam sumber 2022–2026 yang dicatat sebagai terverifikasi; detail visual halus yang tidak terlihat tetap ditandai **`UNKNOWN`**.

| No | Objek & Sisi / Sudut Pandang | Sumber / Outlet & URL Rujukan | Tanggal / Tahun Bukti | Fakta Visual Terverifikasi (2022–2026) | Status Celah (`UNKNOWN`) |
| --- | --- | --- | --- | --- | --- |
| 1 | **Gerbang Utama Jl. Prof. Dr. Suharso** (tampak depan / barat dari seberang jalan, siang & malam) | Lemon8 (`lemon8-app.com`), Kompasiana (`kompasiana.com`), Radar Banyumas / Disway (`disway.id`) | 2024–2026 (pasca pelebaran gerbang barat akhir 2019; rencana renovasi gerbang timur sempat tertunda) | Struktur gapura/gerbang besar terbuka & lebar (muat bus event); kombinasi warna mencolok **oranye dan putih**; terpasang papan nama / huruf terang bertuliskan **"GELORA SATRIA PURWOKERTO"** dengan pencahayaan lampu/neon box pada malam hari. | Dimensi tinggi/lebar eksak gapura, ketebalan/font persis huruf 3D, bentuk detail pos jaga & portal tiket, serta tampak sisi gerbang timur: **`UNKNOWN`**. |
| 2 | **Stadion Gelora Satria — Tribun Barat (VIP/VVIP) & Atap** (tampak dalam & oblique) | Viva (`viva.co.id`), Suara Merdeka (`suaramerdeka.com`), Detik (`detik.com`), Kumparan (`kumparan.com`), RRI (`rri.co.id`), Wikipedia (`wikipedia.org`) | Sep 2024 – 2025/2026 (proyek renovasi Rp 5 miliar) | **Hanya Tribun Barat (VVIP/VIP) yang memiliki kanopi atap permanen** (struktur atap lama era 1990-an yang dirawat berkala, tidak diganti total). Terpasang kursi tunggal (*single seat*) kombinasi **merah dan biru** di VVIP, VIP, dan tribun barat (sebagian dukungan relokasi kursi GOR Jatidiri). | Tinggi pasti (m) puncak kanopi Tribun Barat, warna eksak lembaran atap dari tampak udara, jumlah persis baris undakan (*rows*), serta tampak **belakang luar Tribun Barat** (fasad luar, jendela, pintu masuk penonton, ruang ganti): **`UNKNOWN`**. |
| 3 | **Stadion Gelora Satria — Tribun Timur, Utara, & Selatan** (tampak dalam & oblique) | Viva (`viva.co.id`), Detik (`detik.com`), Kumparan (`kumparan.com`), YouTube (`youtube.com`, update wajah baru single seat) | 2024–2026 | **Tribun Timur, Utara, dan Selatan berupa tribun beton terbuka tanpa atap**. Renovasi 2024–2025 memasang *single seat* warna **merah dan biru** di tribun timur hingga sebagian tribun selatan. *(Catatan insiden 26 Juli 2026 di Detik/Disway/Tribunnews: tribun rangka besi yang ambruk adalah tribun portabel/sementara untuk Kejurnas Drift Speed Fest, bukan tribun permanen stadion.)* | Pola eksak susunan blok warna merah-biru per sektor, tampak dinding luar timur/utara/selatan, jumlah pintu gerbang keliling luar, dan keberadaan/warna cat mural/signage luar dinding stadion: **`UNKNOWN`**. |
| 4 | **Stadion Gelora Satria — Lapangan Bola & Lintasan Lari (*Running Track*)** (tampak dalam & udara/drone) | Tribunnews (`tribunnews.com`), Antara (`antaranews.com`), Disway (`disway.id`), Viva (`viva.co.id`), YouTube drone lokal (`youtube.com`) | 2024–2026 | Lapangan sepak bola berumput hijau (*Field of Play* dibenahi 2024–2025); **lintasan lari mengelilingi lapangan masih berupa tanah/pasir berkerikil (*gravel*) kusam era 1990-an** (belum tartan merah sintetis; usulan pergantian tartan masih diajukan UPTD Sarpras & PAMI Banyumas). | Warna eksak tanah gravel di foto 2026, kondisi papan skor (*scoreboard*), bench pemain, serta jumlah/posisi/tinggi menara **lampu sorot (*floodlight*)**: **`UNKNOWN`**. |
| 5 | **Gedung Sasana Krida Raga (SKR) Satria** (`w850612421`, tampak massa, atap, & dinding) | UKRI (`ukri.ac.id`), UNDIP (`undip.ac.id`), UII (`uii.ac.id`), UMS (`ums.ac.id`), Pemkab Banyumas (`banyumaskab.go.id`), Toponavi (`toponavi.com`), Trip.com (`trip.com`) | Referensi arsitektural akademik & operasional 2022–2026 | Gedung olahraga *indoor* serbaguna berbentang lebar simetris persegi panjang (`88,4 × 65,7 m` di OSM); struktur atap **rangka ruang (*space frame*)** dengan pendekatan **arsitektur bioklimatik tropis**, elemen atap dak beton kantilever, bukaan **skylight** di bagian atas atap, serta **ventilasi silang / kisi-kisi tinggi (*clerestory* / *sunscreen*)** di bawah garis atap di atas dinding masif bawah-tengah. | Warna cat eksak dinding luar, warna lembaran atap terbaru 2024–2026, bentuk persis kanopi pintu masuk depan, tampilan **sisi belakang & samping**, dan tulisan papan nama 3D pada fasad SKR: **`UNKNOWN`**. |
| 6 | **Taman, Hutan Kota, Jogging Track, Parkir, & Fasilitas Olahraga Sekitar** (tampak permukaan & udara/drone) | Kompasiana (`kompasiana.com`), YouTube video drone (`youtube.com`), Pemkab Banyumas (`banyumaskab.go.id`), Scribd/UNDIP (`scribd.com`, `undip.ac.id`) | 2023–2026 | Kompleks seluas ±12 ha dikelilingi **pepohonan rindang rapat / jalur hijau**; memiliki area parkir luas roda dua & empat di sekitar stadion dan gedung indoor; fasilitas outdoor meliputi lapangan tenis (`w190867769`/`w190867773`), voli pantai (`w190867771`), lapangan basket, arena panjat tebing (*wall climbing*), sirkuit BMX/sepeda cross, dan sirkuit sepatu roda. Ramai aktivitas jogging pagi/sore dan *Sunday Morning* (Sunmor) sepanjang Jl. Prof. Dr. Suharso. | Letak koordinat eksak papan panjat tebing, garis marka petak parkir terbaru, material paving/aspal tiap kantong parkir, serta nama/fungsi eksak 3 tapak gedung tanpa nama (`w190029792`, `w190030104`, `w190029222`): **`UNKNOWN`**. |
| 7 | **Tepi Koridor Jl. Prof. Dr. Suharso (depan & seberang GOR Satria)** | UMP (`ump.ac.id`), Pikiran Rakyat (`pikiran-rakyat.com`), Disway (`disway.id`), Pemkab Banyumas (`banyumaskab.go.id`) | Nov 2024 – 2026 | Koridor kuliner & komersial aktif: **Gramedia Gelora Indah Purwokerto** (Jl. Prof. Dr. Suharso No. 86, resmi buka Nov 2024, gedung *stand-alone* bernuansa **dominan putih** + area parkir luas); **GOR FoodFest** (Jl. Prof. Dr. Suharso No. 88, *food court* terbuka + area duduk luas); deretan ruko kuliner & kafe. | Bentuk atap/warna ruko per persil di sisi timur & barat jalan, foto tampak belakang ruko, dan koordinat tapak persis Gramedia/FoodFest terhadap way OSM tertentu: **`UNKNOWN`**. |

---

## 3. Audit Kode Eksisting vs Kebutuhan Detailing Bagian 1

### Yang sudah ada di `src/world/landmarks/alun-alun-landmarks.js` (L1490–1569) untuk `w194870438`:
- Apron oval mengikuti tapak OSM, dinding luar silinder krem (`h = 10,6 m`) **polos** tanpa bukaan pintu/jendela/kolom luar.
- Lintasan lari gravel cokelat-abu (`#9a8b74`) dan lapangan sepak bola hijau bergaris (`66 × 105 m`).
- 5 undak tribun beton dengan pita *single seat* merah (`#be342d`) dan biru (`#215aa6`) pada Barat/Timur/Selatan (Utara beton terbuka).
- Kanopi atap **khusus Tribun Barat** (`#e9edf0` + fasia biru `#1d5a96` + kolom baja).

### Peningkatan Wajib Bagian 1 (Berbasis Bukti, Tanpa Mengarang `UNKNOWN`):
1. **Stadion Gelora Satria (`w194870438`)**:
   - Pertahankan kanopi khusus **Tribun Barat**, kursi *single seat* **merah & biru** pada Barat/Timur/sebagian Selatan, dan lintasan lari **gravel** cokelat-abu (bukan tartan).
   - Hilangkan tampilan "tabung krem polos": tambahkan artikulasi struktur luar stadion berupa ritme pilar/buttress beton keliling, bukaan gerbang akses penonton menjorok ≥0,45 m, dan profil jendela/kisi ventilasi 3D di bawah tribun barat (menggunakan warna netral terukur tanpa mengarang mural/tenant fiktif; menara lampu sorot **tidak dikarang** posisinya jika belum ada bukti foto posisi pasti — atau dicatat jelas).
2. **Gedung Sasana Krida Raga (`w850612421`)**:
   - Tingkatkan dari kotak `residential` generik menjadi **gedung olahraga bentang lebar** mengikuti tapak OSM `88,4 × 65,7 m` dengan atap rangka ruang (*space-frame*) / kantilever, strip *skylight* atas, kisi ventilasi *clerestory* menjorok ≥0,45 m di bagian atas dinding, dan dinding masif bawah-tengah (warna netral/putih-abu terukur; tidak menempel signage palsu karena foto papan nama fasad SKR masih `UNKNOWN`).
3. **Gerbang Utama GOR Satria di Jl. Prof. Dr. Suharso**:
   - Bangun gerbang utama terbuka & lebar di tepi Jl. Prof. Dr. Suharso dengan palet terverifikasi **oranye & putih** serta huruf timbul 3D **"GELORA SATRIA PURWOKERTO"** (bukan papan stiker datar) sebagai penanda persil resmi kompleks.
4. **Kompleks, Persil, & Lingkungan (Skala 2–4)**:
   - Tata relasi terpadu antara Stadion (`w194870438`) ↔ Sasana Krida Raga (`w850612421`) ↔ Lapangan Voli Pantai (`w190867771`) & 2 Lapangan Tenis (`w190867769`/`w190867773`) ↔ 3 poligon taman (`w190029934`, `w191323682`, `w194911687`) ↔ kantong parkir (aspal/paving gelap-abu, bukan tanah krem kosong).
   - Perkaya **pepohonan rindang / Hutan Kota & jalur jogging** mengelilingi tepi kompleks GOR Satria (saat ini kotak eksklusi pohon `[1655, -1035, 1935, -760]` di `district-builder.js` terlalu lebar dan mengosongkan sisi hijau sekitar stadion).
   - 3 tapak gedung tanpa nama (`w190029792`, `w190030104`, `w190029222`) ditingkatkan sebagai massa fasilitas olahraga/publik skala kompleks yang proporsional **tanpa memberi nama/signage karangan** (`UNKNOWN`).

---

## 4. Ringkasan Tabel `UNKNOWN` (Dilarang Mengarang)

| Kategori | Detail yang Berstatus `UNKNOWN` | Aturan Saat Implementasi |
| --- | --- | --- |
| **Stadion Gelora Satria** | Tinggi eksak (m) puncak kanopi Tribun Barat; warna eksak lembaran atap dari udara; jumlah persis undakan (*rows*) tiap tribun; tampak belakang/luar dinding Tribun Barat, Timur, Utara, Selatan; jumlah, letak, dan tinggi pasti menara lampu sorot (*floodlight*); desain/letak papan skor. | Gunakan proporsi struktur stadion realistis berbasis tapak OSM `148,9 × 204,9 m`; jangan memasang teks/logo/signage dinding luar atau menara lampu fiktif yang tidak berbukti. |
| **Gedung Sasana Krida Raga (`w850612421`)** | Warna eksak cat dinding luar & warna penutup atap 2024–2026; bentuk kanopi pintu masuk utama; tampak sisi belakang & samping; teks/desain papan nama fasad. | Gunakan arsitektur bentang lebar bioklimatik (*space-frame*, *skylight*, *clerestory*) terverifikasi dengan palet publik netral; jangan mengarang papan nama fasad. |
| **3 Gedung Kompleks GOR Lainnya** | Identitas/nama gedung, fungsi pasti, bentuk atap, dan warna dinding untuk `w190029792` (`2.796 m²`), `w190030104` (`1.281 m²`), dan `w190029222` (`652 m²`). | Render sebagai gedung publik/olahraga netral sesuai tapak OSM tanpa signage nama. |
| **Gerbang & Fasilitas Sekitar** | Tinggi/lebar eksak gapura utama Jl. Prof. Dr. Suharso, detail font/logo di samping teks `"GELORA SATRIA PURWOKERTO"`, kondisi fisik gerbang sisi timur, koordinat eksak papan panjat tebing & sirkuit sepatu roda, serta letak persis marka parkir. | Modelkan gerbang utama lebar warna oranye-putih dengan huruf timbul 3D `"GELORA SATRIA PURWOKERTO"` seperlunya sesuai bukti 2024–2026; jangan mengarang gerbang timur atau fasilitas tanpa tapak OSM. |

---

## 5. Daftar Sumber Rujukan (Diakses `2026-12-25`)

- **Atlas OSM & Kompilasi Lokal**: `data/raw/osm/purwokerto-timur.raw.json`, `public/data/districts/purwokerto-timur.json` (`w194870438`, `w850612421`, `w190029792`, `w190030104`, `w190029222`, `w190867771`, `w190867769`, `w190867773`, `w190029934`, `w191323682`, `w194911687`, `w190866526`, `w190138730`, `w190138728`).
- **Berita & Publikasi Resmi 2022–2026**:
  - `viva.co.id`, `suaramerdeka.com`, `rri.co.id` — Renovasi Stadion Satria Purwokerto Rp 5 miliar & pemasangan *single seat* merah-biru (Sep 2024–2025).
  - `tribunnews.com`, `antaranews.com`, `disway.id` — Kondisi lintasan lari gravel/tanah era 1990-an & usulan revitalisasi tartan (2024–2026); pelebaran gerbang barat & gerbang timur (`disway.id`).
  - `detik.com`, `kumparan.com`, `wikipedia.org`, `banyumaskab.go.id` — Struktur tribun beratap khusus sisi barat (VVIP/VIP), kapasitas, pengelolaan Dinporabudpar/UPTD Sarpras GOR Satria; insiden tribun sementara Kejurnas Drift 26 Jul 2026 (`detik.com`, `disway.id`, `tribunnews.com`).
  - `lemon8-app.com`, `kompasiana.com` — Dokumentasi gerbang utama GOR Satria Jl. Prof. Dr. Suharso warna oranye-putih & papan nama `"GELORA SATRIA PURWOKERTO"` (2024–2026), suasana Sunmor/CFD.
  - `ump.ac.id`, `pikiran-rakyat.com`, `disway.id` — Grand Opening Gramedia Gelora Indah Jl. Prof. Dr. Suharso No. 86 (Nov 2024, bangunan *stand-alone* dominan putih); GOR FoodFest No. 88 (`banyumaskab.go.id`).
  - `toponavi.com`, `trip.com`, `maptons.com` — Koordinat GPS & Plus Code `H7P2+73C` (`-7.4143038, 109.2501403`) Gedung Sasana Krida Raga Satria.
  - `ukri.ac.id`, `undip.ac.id`, `uii.ac.id`, `ums.ac.id`, `scribd.com`, `youtube.com` — Kajian arsitektur bioklimatik tropis, rangka ruang (*space frame*), *skylight*, ventilasi silang Sasana Krida Raga & tata guna kompleks ±12 ha + rekaman drone lokal.
