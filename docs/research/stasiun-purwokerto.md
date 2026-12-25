# Riset Tier A — Stasiun Purwokerto (PWT)

Tanggal riset: `2026-12-25` (pembaruan riset kondisi terbaru 2024–2026)
Wilayah: `Purwokerto Barat` (Kelurahan Kober — Daop 5 Purwokerto, PT KAI)
Provenance: `verified` (OSM lokal + publikasi resmi PT KAI/berita 2023–2026; rincian tak terlihat ditandai `UNKNOWN`)

---

## Tahap 1 — Atlas OSM Lokal (`data/raw/osm/purwokerto-barat.raw.json`)
- **Bangunan Utama Stasiun Purwokerto**: `w190400100`, `building=train_station`, operator `Kereta Api Indonesia`, pusat **`[-1377.2, -547.4]` m**, dimensi bbox **`22,4 m × 88,5 m`**.
- **Hall Timur Stasiun Purwokerto**: `w867542859`, pusat **`[-1335.0, -610.4]` m**, dimensi bbox **`31,0 m × 38,3 m`**.
- **Skybridge Stasiun Purwokerto**: `w874773228`, `layer=1`, pusat **`[-1365.7, -618.2]` m**, dimensi bbox OSM **`32,7 m × 10,2 m`**.
- **Pintu Barat Stasiun Purwokerto**: `w1573340770`, pusat **`[-1416.2, -378.6]` m**, dimensi bbox **`14,8 m × 57,9 m`**.
- Koridor jalur rel aktif (jalur 1–5+) membentang utara–selatan di antara zona barat (Pintu Barat / akses Jl. Kober) dan zona timur (Hall Timur / akses Jl. Stasiun).

---

## Tahap 2 & 3 — Bukti Publik, Renovasi & Kondisi Terkini (2024–2026)

### 1. Orientasi Akses & Integrasi Transportasi
- **Sisi Timur / Pintu Timur**: Diakses melalui **Jl. Stasiun** (terhubung ke koridor pusat kota / Jl. Jenderal Soedirman), menjadi sisi pelayanan historis dengan area *drop-off*, layanan pelanggan, dan area komersial/tenant modern (`thalita-rentcar.com`, `anindyakarya.co.id`, `viva.co.id`).
- **Sisi Barat / Pintu Barat & Akses Jl. Kober**: Terhubung dengan **Jl. Kober** dan **Jl. Pemuda**; dibuka dan dikembangkan untuk memecah kepadatan sisi timur, dilengkapi ruang tunggu, sentra UMKM, kantong parkir, jalur pedestrian ke Terminal Pasar Pon, serta **integrasi langsung moda Bus Trans Banyumas (2026)** (`rri.co.id`, `inews.id`, `tribunnews.com`, `suaramerdeka.com`).

### 2. Skybridge & Hall Kaca Modern (Zona 2)
- **Skybridge**: Diresmikan akhir Desember 2023, berdimensi panjang **`36 m`** dan lebar **`6 m`**, dilengkapi lift, eskalator lantai 1–2, serta gerbang *face recognition boarding* (`kai.id`, `kompas.com`, `detik.com`, `beritasatu.com`, `idxchannel.com`).
- **Fungsi & wujud**: Menghubungkan gedung loket / *customer service counter* modern minimalis (±60 m²) di akses Jl. Kober menuju **ruang tunggu Zona 2 berkonsep bangunan kaca transparan modern minimalis** (`kai.id`, `kompas.com`, `beritasatu.com`).
- **Fasilitas penumpang**: Terdapat **Lounge Serayu** (interior bernuansa Jawa klasik untuk penumpang kelas premium), area komersial, serta fasad eksterior bergaya modern minimalis dominan **putih, abu-abu netral, kaca transparan, dan aksen identitas KAI** (`kai.id`, `wartaevent.com`, `asianpost.id`).

### 3. Proyek Peninggian Peron & Overcapping Kanopi Baru (2024–Desember 2025)
- Sepanjang 2024 hingga target penyelesaian Desember 2025, PT KAI melaksanakan proyek besar **peninggian dan perpanjangan peron hingga `300 m`** beserta pemasangan **kanopi peron (*overcapping*) rangka baja baru yang panjang** di sisi utara dan selatan untuk menaungi jalur 1 hingga jalur 5 (`viva.co.id`, `semboyan35.com`, `scribd.com`).

---

## Koreksi Arsitektural Wajib vs Model v0.1 (`alun-alun-landmarks.js`)
1. **Perpanjang & tingkatkan kanopi peron (*overcapping*)**: Model v0.1 hanya menempatkan satu pelat abu-abu pendek `128 m` (`BoxGeometry(26, 0.8, 128)`). Berdasarkan renovasi 2024–2025, peron telah diperpanjang hingga ~`300 m` dengan kanopi panjang berangka baja/tiang penopang sejajar rel (minimal perpanjang rentang kanopi sesuai jalur stasiun dan beri struktur kolom/rangka atap, bukan pelat melayang).
2. **Modernisasi fasad Bangunan Utama, Hall Timur & Pintu Barat**: Model v0.1 memberi atap genteng terakota generik penuh pada Bangunan Utama dan Pintu Barat tanpa bukaan kaca menjorok. Perbarui dengan **fasad modern minimalis putih–abu-abu berjendela/kaca menjorok >= 0,45 m**, **kanopi *drop-off* pintu timur & barat**, serta **Hall Timur / Zona 2 berkaca transparan penuh berbingkai rangka baja**.
3. **Artikulasi Skybridge**: Tambahkan inti lift/tangga/eskalator vertikal di kedua ujung *skybridge* (`36 m × 6 m`) agar jembatan tidak tampak melayang terputus, lengkap dengan dinding kaca dan atap putih-abu modern.
4. **Halaman & integrasi Trans Banyumas**: Tambahkan plaza *drop-off* Pintu Timur (Jl. Stasiun) dan Pintu Barat (Jl. Kober) termasuk teluk halte/akses Bus Trans Banyumas, serta bingkai signage 3D **"STASIUN PURWOKERTO"** (dilarang papan stiker PNG datar).

---

## Bagian `UNKNOWN` (dilarang mengarang detail tak terverifikasi)
- **UNKNOWN**: Profil penampang persis rangka baja *overcapping* kanopi baru 2025 (pelana vs lengkung vs datar miring), tinggi bersih (*clearance*) kanopi dalam meter, serta warna eksak cat rangka baja dan ACP dinding samping terbaru.
- **UNKNOWN**: Detail tampak belakang depo lokomotif/bengkel kereta di luar area peron utama dan tata letak MEP di atas atap Hall Timur & Bangunan Utama.
- **UNKNOWN**: Dimensi eksak dan bentuk huruf channel 3D logo KAI terbaru pada fasad Pintu Timur dan Pintu Barat (belum diperiksa langsung lewat foto Street View terbaru).

---

## Sumber Rujukan (diakses `2026-12-25`)
- Atlas OSM lokal: `data/raw/osm/purwokerto-barat.raw.json` (`w190400100`, `w867542859`, `w874773228`, `w1573340770`)
- Publikasi resmi & media: `kai.id`, `kompas.com`, `detik.com`, `beritasatu.com`, `idxchannel.com`, `viva.co.id`, `rri.co.id`, `inews.id`, `tribunnews.com`, `suaramerdeka.com`, `wartaevent.com`, `tirto.id`, `asianpost.id`, `semboyan35.com`, `thalita-rentcar.com`, `anindyakarya.co.id`, `wikipedia.org`, `scribd.com`

## Audit operasi 25 Desember 2026

DJKA mendokumentasikan layanan Daop 5 pada Nataru 2025/2026. Dokumentasi Skybridge Holiday pertengahan 2026 menunjukkan Stasiun Purwokerto (PWT) beroperasi. RRI pada 2026 mendokumentasikan eks Stasiun Timur sebagai situs sejarah. Atlas OSM lokal menandai bangunan bekas stasiun sebagai w1137973194 (disused:railway=station) dan segmen Purwokerto–Wonosobo serta Maos–Purwokerto Timur sebagai rel lama. Saringan diterapkan sebelum pembuatan jembatan rel, ballast, dan rute kereta. Status operasi setiap jalur servis tanpa tag lifecycle tetap **UNKNOWN** bila sumber operasi tidak merinci jalurnya.

- [DJKA, laporan angkutan Nataru 2025/2026](https://djka.kemenhub.go.id/files/202602/Laporan%20Posko%20Angkutan%20Nataru%2020252026.pdf#page=41)
- [Dokumentasi Skybridge Holiday 2026](https://www.youtube.com/watch?v=ZTlDxHKNrQc)
- [RRI, riwayat eks Stasiun Timur Purwokerto](https://rri.co.id/purwokerto/regional/2723614/mengenal-kembali-bangunan-heritage-purwokerto-lewat-pemodelan-3d)
