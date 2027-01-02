# Riset Tier A — Rita SuperMall Purwokerto (& Rencana Swiss-Belhotel)

**28 Desember 2026 — pelengkapan persil 1-kompleks.** Tapak OSM 14 titik `w196614979` dan jalan belakang terbuka (`w182797766` Jl. Brig. Jend. Slamet Riyadi) dipertahankan penuh. Ditambahkan **apron drop-off & kantong parkir depan bermarka putih** (`rita-front-dropoff-apron`) di sisi utara mengapit jalur putar OSM `w789736786` (bebas dari badan Jl. Jend. Soedirman), **bollard pengaman keliling & planter curb** (`rita-perimeter-bollards`) di muka utara dan setback barat, serta **apron bongkar-muat/servis belakang** (`rita-rear-service-apron`) bergaris peringatan kuning yang sepenuhnya berada di dalam inset selatan `w196614979` sehingga jalan belakang tetap terbuka 100%. Rincian jumlah petak parkir aktual dan posisi pintu *loading dock* persis tetap **`UNKNOWN`**.

**27 Desember 2026 — pembaruan Part 1 dari foto primer `#05` April 2026.** Signage 3D utara dipisah warnanya mengikuti `#05`: `RITA` merah dan `SuperMall` biru (bersama emblem biru-merah). Dinding sisi barat atas dilapisi panel beton polos pucat sesuai sisi kanan foto `#05`, seluruhnya tetap di dalam poligon OSM 14 titik `w196614979` tanpa mengganggu jalan belakang maupun rangka struktur atas terbuka yang belum beroperasi. Rincian struktur rangka belakang, nama resmi jalan servis belakang, dan elevasi selatan/timur rinci tetap **`UNKNOWN`**.

**26 Desember 2026, pembaruan dari foto primer #05 April 2026.** Dari plaza bendera utara Alun-alun tampak kaca biru, tulisan Rita, dan rangka terbuka lantai atas di belakang massa utama. Model menampilkan balok dan tiang dalam batas atap tanpa menambahkan tenant atau menara hotel aktif. Susunan pasti struktur belakang, detail mekanikal atap dan akses interior tetap **UNKNOWN**. Jalan Brigadir Jenderal Slamet Riyadi di belakang mall (`w182797766`) tetap jalur tersendiri di luar volume baru.

Tanggal riset: `2026-12-25` (pembaruan riset kondisi terbaru 2024–2026)
Wilayah: `Purwokerto Timur` (Pereng, Kelurahan Sokanegara — sisi selatan Alun-alun Purwokerto)
Provenance: `verified` (OSM lokal + publikasi resmi/arsitek/berita 2016–2026; rincian tak terlihat ditandai `UNKNOWN`)

---

## Tahap 1 — Atlas OSM Lokal (`data/raw/osm/purwokerto-timur.raw.json`)
- **Rita Supermall**: `w196614979`, `shop=mall`, alamat resmi **Jl. Jenderal Sudirman No. 296, Pereng, Sokanegara, Purwokerto Timur, 53115/53116**, pusat bbox **`[-458.6, 181.1]` m** (`-7.42572, 109.23030`), dimensi bbox tapak **`145,3 m × 91,8 m`**.
- Tidak memiliki tag `height` maupun `building:levels` di OSM lokal.
- **Posisi relatif terverifikasi dari koordinat OSM**: Berada langsung di sisi **SELATAN** Alun-alun Purwokerto (`-7.42447` vs `-7.42572`).

---

## Tahap 2 & 3 — Bukti Publik, Arsitektur & Kondisi Terkini (2024–2026)

### 1. Status Gedung & Fakta Kritis Menara Swiss-Belhotel
- **Rita SuperMall beroperasi penuh** sejak 19 Desember 2016 sebagai pusat perbelanjaan terbesar di Purwokerto (`wikipedia.org`, `et-envirotec.com`).
- **Jumlah lantai eksisting mal**: Struktur bangunan utama tercatat setinggi **6 lantai** secara keseluruhan — mencakup **3 lantai basement parkir** dan **4–5 lantai ritel/hiburan di atas tanah** (LG, L1–L2 Rita Pasaraya & Gramedia, L3 permainan/MR.DIY, hingga L5 bioskop CGV) (`wikipedia.org`, `et-envirotec.com`).
- **Status Menara Swiss-Belhotel (KOREKSI BESAR vs v0.1)**:
  - Dalam masterplan *mixed-use development* awal (PT Rita Ritelindo / arsitek Enviro Tec / kontraktor Adhi Karya), memang direncanakan menara **Swiss-Belhotel** (~270 kamar, rencana awal 18–22 lantai) di atas podium mal (`et-envirotec.com`, `kemdiktisaintek.go.id`, `suaramerdeka.com`).
  - Namun dalam kenyataan hingga 2024–2026, pembangunan dan operasional menara hotel tinggi tersebut **terhenti/tidak terwujud (mangkrak/belum beroperasi)** karena kendala perizinan serta regulasi batas ketinggian bangunan di sekitar Alun-alun & garis pandang Pendopo Si Panji (**Perda Kab. Banyumas No. 6 Tahun 2002 Pasal 30–31**) (`wikipedia.org`, `viva.co.id`).
  - Konfirmasi silang: Predikat gedung pencakar langit pertama/tertinggi di Purwokerto (~10 lantai / 53 m, diresmikan 2021) dipegang oleh **UMP Tower (KH AR Fachruddin)**, bukan menara hotel di atas Rita SuperMall (`ump.ac.id`, `wikipedia.org`).

### 2. Fasad, Kanopi Masuk & Signage 3D
- **Fasad dinding tirai kaca biru & panel putih**: Eksterior podium dilapisi **kaca laminasi (*laminated glass curtain wall*) dengan gradasi warna biru (*blue tone*)** yang dipadukan panel cladding kontemporer berwarna **putih dan biru** (identitas Rita Group) (`et-envirotec.com`, `wikipedia.org`).
- **Atrium & kanopi kaca pintu masuk utama (sisi utara)**: Pada bagian pintu masuk utama menghadap Jl. Jenderal Soedirman terdapat atrium setinggi dua lantai (*double height*) dengan **kanopi kaca bersistem *spider fittings*** yang menjorok terbuka ke arah jalan seperti lentera bercahaya (`et-envirotec.com`).
- **Signage 3D**: Di bagian atas/fasad utara menghadap Jl. Jenderal Soedirman & Alun-alun terpasang huruf timbul (*letter sign*) berukuran besar bertuliskan **"RITA SUPERMALL"** (`wikipedia.org`). Harus dimodelkan sebagai huruf channel 3D/bingkai timbul (dilarang papan stiker datar sesuai Rule 5).

### 3. Atap / *Roof Level* (Fasad Kelima)
- Dokumentasi perancang (`et-envirotec.com`) dan rekaman pengunjung (`youtube.com`) menunjukkan bagian atas podium (*roof level*) dimanfaatkan untuk **area terbuka/kuliner rooftop dengan pemandangan Alun-alun & Gunung Slamet**, serta rancangan **sky garden**, **dek hiburan luar ruang (*outdoor entertainment deck*)**, dan **dek kolam renang podium (*swimming pool deck*)**.
- **Helipad**: **TIDAK terverifikasi** keberadaannya pada dokumen arsitektur maupun publikasi (ditandai `UNKNOWN`, dilarang mengarang helipad).

### 4. Koridor Jalan Sekitar & Kebersihan Jalan Belakang (Sisi Selatan)
- **Utara (Depan)**: **Jl. Jenderal Soedirman** (jalan protokol utama, berhadapan langsung dengan Alun-alun Purwokerto) (`wikipedia.org`).
- **Selatan (Belakang — KRITIS!)**: **Jalan Pereng** (terhubung dengan ruas **Jl. Brigadir Jenderal Slamet Riyadi**), merupakan akses kendaraan belakang/servis di kawasan Pereng, Kelurahan Sokanegara (`tribunnews.com`, `geoview.info`, `cfcindonesia.com`).
- **Timur**: Kawasan pertokoan mengarah ke **Jl. Ragasemangsang** (`banyumaskab.go.id`).
- **Barat**: Koridor komersial/perbankan menuju Jl. Masjid & kawasan Museum Bank BRI (`tiket.com`).

---

## Koreksi Arsitektural Wajib vs Model v0.1 (`alun-alun-landmarks.js`)
1. **Hapus menara pencakar langit Swiss-Belhotel fiktif**: Model v0.1 menaruh menara kaca tinggi jadi (`48 × 30 × 28 m` hingga ketinggian `47+ m`) di atas podium. Berdasarkan fakta 2024–2026, menara Swiss-Belhotel tidak beroperasi/tidak terwujud sesuai rencana 20 lantai; model harus berupa **podium mal 5–6 tingkat di atas tanah (~18–22 m total)** tanpa menara hotel tinggi fiktif (kecuali jika foto udara langsung membuktikan adanya *structural core stub* tertentu).
2. **Bebaskan Jalan Pereng di belakang (selatan) Rita SuperMall**: Model v0.1 mengekstrusi kotak persegi panjang penuh `142 × 88 m` (plus pelat `143,6 × 89,6 m` dan sirip `89,8 m`) berbasis bbox, sehingga **menelan badan Jalan Pereng di sisi selatan**. Geometri wajib mengikuti **poligon tapak OSM aktual `w196614979`** dengan *setback* / apron servis yang rapi agar koridor **Jl. Pereng** sepenuhnya terbuka dan bebas tabrakan!
3. **Detail atap (*fifth facade*), bukan dak putih polos**: Ganti atap kotak kosong dengan tata ruang *roof level* berartikel: parapet perimeter, zona *sky garden* / tanaman teras, area dek terbuka kuliner/hiburan, skylight atrium tengah, dan blok ruang mesin MEP/chiller proporsional (tanpa mengarang helipad).
4. **Kanopi kaca pintu utara & signage 3D**: Ganti kanopi beton masif (`BoxGeometry`) menjadi **kanopi kaca transparan berangka baja (*spider-fitting canopy*)** di depan atrium ganda utara, dan ganti kotak hitam kosong (`darkRecessMat`) menjadi **signage 3D timbul "RITA SUPERMALL"** dengan lis biru/putih.

---

## Bagian `UNKNOWN` (dilarang mengarang detail tak terverifikasi)
- **UNKNOWN**: Tinggi pasti (dalam meter desimal) parapets atap podium eksisting dan ada-tidaknya *core* beton pendek sisa persiapan menara hotel di sisi atap belakang/timur.
- **UNKNOWN**: Keberadaan **helipad** (tidak ditemukan bukti — jangan tambahkan) serta tata letak persis unit HVAC/chiller, dek kolam renang aktual terbangun vs rencana desain, dan ukuran persis skylight atrium dari citra satelit/oblique terbaru.
- **UNKNOWN**: Posisi eksak pintu *loading dock*, ramp parkir basement sisi Jl. Pereng, dan artikulasi tampak belakang (*south elevation*) per meter.
- **UNKNOWN**: Daftar penyewa tambahan di luar yang terkonfirmasi publik (Rita Pasaraya, Gramedia, MR.DIY, CGV); sesuai Rule 5 dilarang memasang papan penyewa karangan.

---

## Sumber Rujukan (diakses `2026-12-25`)
- Atlas OSM lokal: `data/raw/osm/purwokerto-timur.raw.json` (`w196614979`)
- Arsitektur & status bangunan: `et-envirotec.com`, `wikipedia.org`, `kemdiktisaintek.go.id`, `viva.co.id`, `suaramerdeka.com`, `ump.ac.id`, `antaranews.com`
- Lokasi & koridor jalan sekitar: `tribunnews.com`, `geoview.info`, `cfcindonesia.com`, `banyumaskab.go.id`, `tiket.com`, `waze.com`

## Audit signage 25 Desember 2026

Tapak OSM w196614979 cocok dengan Overture GERS da7a93d2-5ec8-4a95-82db-2f079075d0bd, bersumber dari w196614979@6. Foto dari sisi utara Alun-alun bertanggal 10 Desember 2025 menunjukkan tulisan merah di atas muka kaca dan lambang biru di sebelah kiri. Foto oblique terbit Maret 2023 menunjukkan huruf serif RITA SuperMall, aksen merah pada lambang, dan lettering terbuka. Fasad utara memakai huruf ekstrusi merah dan emblem biru-merah dari kurva foto. Ukuran, bentuk presisi emblem, dan warna cat siang di luar foto tetap **UNKNOWN**. Papan sisi timur lama dihapus sambil menunggu bukti posisi dan bentuk. Struktur hotel belakang yang tampak mentah pada foto 2025 tidak dimodelkan sebagai bangunan beroperasi.

- [Foto utara dari Alun-alun, 10 Desember 2025](https://www.shutterstock.com/image-photo/purwokrtojawa-tengah-10-desmber-2025rita-super-2712302989)
- [Foto oblique fasad dan lettering, 2023](https://www.radarcirebon.tv/2023/03/15/ada-apa-aja-ya-di-rita-super-mall-purwokerto/)
- [Liputan kondisi operasional 2026](https://seputarbanyumas.com/banyumas/rita-supermall-purwokerto-padat)
