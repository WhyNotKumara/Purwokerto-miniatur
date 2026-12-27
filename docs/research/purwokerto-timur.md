# Riset & Rencana Detailing Bagian 1 — Purwokerto Timur

- **Tanggal riset & audit**: `2026-12-25`
- **Cakupan**: **Bagian 1 dari 5 wilayah v0.1** — **Kecamatan Purwokerto Timur** (`Arcawinangun`, `Kranji`, `Mersi`, `Purwokerto Lor`, `Purwokerto Wetan`, `Sokanegara`), fokus utama **Kompleks GOR Satria** dan **kawasan/koridor Purwokerto Timur**.
- **Referensi foto resmi (`D:\PurwokertoMiniatur\bahan`)**: Belum ada folder foto lokal di `bahan/` untuk Bagian 1 (`AGENTS.md` §2). Riset menggunakan web search publikasi & dokumentasi visual **2022–2026** (prioritas 2024–2026) serta atlas geospasial OSM + Overture Maps lokal. Foto hanya sebagai **acuan mata**, tidak ditempel sebagai tekstur dan tidak didistribusikan sebagai aset.
- **Pengecualian merek dagang (`AGENTS.md` §5)**: Merek dagang **Gacoan** (termasuk outlet di Jl. Dr. Soeparno No. 99) dan **Dikichi** dikecualikan — **tidak** direncanakan maupun dibuat signage-nya.
- **Keterkaitan dokumen**: Rincian khusus Tier A GOR Satria ada di [gor-satria.md](file:///D:/PurwokertoMiniatur/docs/research/gor-satria.md); audit lintas koridor kota di [koridor-komersial-purwokerto.md](file:///D:/PurwokertoMiniatur/docs/research/koridor-komersial-purwokerto.md); audit sungai & jembatan di [sungai-dan-jembatan.md](file:///D:/PurwokertoMiniatur/docs/research/sungai-dan-jembatan.md).

---

## 1. Profil Wilayah & Audit Data Geospasial Eksak (`@pwt-timur-data` #15)

- **Batas administratif**: HDX/BPS/Kemendagri `id3302730_purwokerto_timur.geojson` (CC BY-IGO), mencakup 6 kelurahan (`Arcawinangun`, `Kranji`, `Mersi`, `Purwokerto Lor`, `Purwokerto Wetan`, `Sokanegara`).
- **Luas**: **`8,27 km²`** | **Centroid XZ**: `[1673.3, -124.8]` m | **Elevasi Copernicus DEM**: **`65,0–98,7 m`** (rata-rata `80,7 m`), dengan latar utara **Gunung Slamet** tetap aktif sejak v0.1.
- **Ukuran payload**: `3.967,5 KB` (`public/data/districts/purwokerto-timur.json`).
- **Kepemilikan modul (`scripts/who-owns.mjs`)**: distrik oleh `src/world/district-builder.js`; Tier A GOR Satria (`w194870438`) oleh `src/world/landmarks/alun-alun-landmarks.js` (`bespoke-shapes.json`).

### 1.1 Bangunan (`19.662` — Wajib Dipertahankan, Tidak Boleh Berkurang)

| Metrik Bangunan Purwokerto Timur | Jumlah Eksak | Persentase / Rincian |
| --- | ---: | --- |
| **Total bangunan terkompilasi** | **19.662** | `2.377,5 bgn/km²` |
| — Asal **OSM** | **13.293** | `67,61%` |
| — Overture Maps **diperkaya (*enriched*)** ke OSM | **3** | Diperkaya atributnya |
| — Overture Maps **ditambahkan (*gap-fill* sesudah dedup)** | **6.369** | `32,39%` (`gob` Google Open Buildings `4.778`, `ms` Microsoft `1.556`, `osm` `35`) |
| — Overture ditolak saat dedup/kompilasi | `248` (+`1` lifecycle) | `bespoke=14`, `roadRailWater=232`, `selfDup=2`, `sliverOrSmall=0`, `+1` lifecycle-filtered |
| **Kelas (`b.k`)**: `residential` | **19.587** | `99,62%` *(gap tagging: mayoritas ruko/komersial/publik hanya `building=yes`)* |
| **Kelas (`b.k`)**: `civic` | **52** | `0,26%` |
| **Kelas (`b.k`)**: `commercial` | **23** | `0,12%` |
| **Kelas (`b.k`)**: `industrial` / `dormitory` | **0** / **0** | `0,00%` |
| **Atap (`b.rf`)**: `hip` (limasan) | **15.747** | `80,09%` |
| **Atap (`b.rf`)**: `flat` (datar) | **3.915** | `19,91%` |
| **Atap (`b.rf`)**: `gable` (pelana) | **0** | `0,00%` *(gap: `compile-world.mjs` hanya memberi `gable` pada `industrial`/`roof_shape=gabled`)* |
| **Warna Overture eksplisit (`rc`/`fc`)** | **0** | Seluruh warna dinding & atap prosedural saat ini dibangkitkan dari palet kode |
| **Sumber tinggi (`b.hs`)** | `19.662` | `osm:height=4`, `osm:levels=10`, `overture=0`, `estimated=19.648` (`99,93%`) |
| **Rentang & distribusi tinggi (`b.h`)** | `3,0–19,1 m` | Rata-rata `4,82 m` (maks `Satria Plaza Blok A & B`). `<4m: 5.133`; `4–6m: 11.456`; `6–10m: 3.045`; `10–15m: 18`; `≥15m: 10` |
| **Cek merek dikecualikan (`Gacoan`, `Dikichi`)** | **0** | `0` kecocokan nama di dataset OSM/Overture Purwokerto Timur |

> **Anomali tagging OSM yang tercatat**: `w867542264` di Kelurahan Mersi (`[3537.5, 253.0]`, `8.430 m²`) bertag `building=yes` + `name="running field"`, sehingga terekstrusi sebagai bangunan `residential` `5,5 m` beratap `hip`. Data mentah OSM tidak boleh diedit; penanganan visual/kompilasi harus dicatat secara transparan.

### 1.2 Jalan & Gang (`1.242` Segmen) + Audit Filter/LOD & Gap OSM

- **Total segmen jalan & gang terkompilasi**: **`1.242`** (`101` nama jalan unik; **`14`** segmen bertag nama `Gang`, antara lain `Gang Mas Cilik` 5 seg, `Jl. Dr. Soeparno Gang Perintis I/II/III` 3 seg, `Jl. Sekolah Teknik Gang V` 2 seg, `Gang Cempaka`, `Gang Aditya`, `Gang Melati III`, `Gang Kenanga`).

| Kelas Kompilasi (`r.c`) | Lebar Default (`r.w`) | Jumlah Segmen | Rincian Tag `highway=*` OSM Mentah |
| --- | ---: | ---: | --- |
| `trunk` | — | **0** | `0` |
| `primary` | `11,5 m` | **32** | `primary=32` |
| `secondary` | `8,5 m` | **19** | `secondary=19` |
| `tertiary` | `6,5 m` | **46** | `tertiary=45`, `tertiary_link=1` |
| `residential` | `4,5 m` | **854** | `residential=666`, `living_street=185`, `unclassified=3` |
| `service` | `3,0 m` | **275** | `service=275` (`1` bertag `underground: true`, yaitu `w580387002` di Pasar Wage) |
| `path` | `2,0 m` | **16** | `footway=8`, `path=6`, `pedestrian=2` |
| **Total** | — | **1.242** | **`0` kelas `highway=*` OSM dibuang** (`rawHwDropped = {}`) |

- **Audit LOD & render**: Di `src/world/district-builder.js` & `src/main.js`, **seluruh kelas jalan & gang (`trunk` s.d. `path`) dirender permanen di semua tingkat zoom dan preset** (tidak ada culling LOD yang menyembunyikan gang/jalan lokal).
- **Bug minor teridentifikasi**: `district-builder.js` baris 556 belum melewati `r.underground`, sehingga `w580387002` (akses bawah tanah Pasar Wage) masih tergambar di permukaan.
- **Catatan `w190866526` (`Satria Dirt Track`)**: bertag `highway=cycleway` di OSM mentah, titik tengahnya di luar batas kelurahan Purwokerto Timur sehingga tidak masuk `pt.roads`.
- **Pelaporan jujur gap data OSM (`AGENTS.md` §4.5)**:
  1. Gang-gang sempit permukiman yang tidak terdigitasi di ekstrak OSM mentah (`data/raw/osm/purwokerto-timur.raw.json`) memang belum ada — **dilarang mengarang gang fiktif**; dicatat jujur sebagai kekurangan data OSM.
  2. Ekstrak OSM lokal hanya memuat `32.645` `way` dan **`0` `node`**, sehingga `namedPoints = 0` dan **`0` halte Trans Banyumas (`highway=bus_stop`)** terekam pada data OSM lokal.

### 1.3 Sungai (`13`), Jembatan (`16`), `unknownWaterCrossings = 0`, LandPolys (`90`), & Lifecycle-Filtered

- **Sungai / saluran (`waterways = 13`)**: `1` `river` (`w194063072` **Kali Kranji**, lebar `10 m`), `11` `stream` (`w190866519` Kranji + 10 tanpa nama, lebar `3,5 m`), `1` `drain` (`w259549614`, lebar `3,5 m`). Semua dipotong di bawah permukaan elevasi Copernicus dengan tebing dan tanggul (`river-channels.js`).
- **Jembatan sungai terverifikasi OSM (`waterBridges = 16`)**, **`unknownWaterCrossings = 0`** (tidak ada penyeberangan sungai tanpa tag jembatan):
  - Atas `w194063072` (Kali Kranji — `6` jembatan): `w189172332` **Jl. Jend. Sudirman** (`primary`, DPU Banyumas `KB.33.002.343.06`, `deckWidth = 15,8 m`, `spans = 2`), `w438929822` Jl. Jend. Gatot Subroto (`primary`), `w189803985` Jl. Dr. Angka (`tertiary`), `w189193801` Jl. Kranji (`residential`), `w190866505` (unnamed `residential`), `w733251277` (unnamed `service`).
  - Atas `w211849129` (`4` jembatan): `w211849151` Jl. Jend. Ahmad Yani (`tertiary`), `w189195271` Jl. Gereja (`tertiary`), `w211849079` SMPN 3 (`service`), `w211849087` (unnamed `residential`).
  - Atas `w190866519` (Kranji — `3` jembatan): `w997599880` Jl. Gerilya–Soedirman (`secondary`), `w196102005` & `w926506500` (unnamed `residential`).
  - Atas `w778468934` (`2` jembatan): `w778468941`, `w778468944` (unnamed `residential`).
  - Atas `w190130347` (`1` jembatan): `w561406852` (unnamed `residential`).
  - *(Catatan: terdapat `11` way jalan lain bertag `bridge=yes` di `pt.roads` — a.l. `w1252861712` Adipati Mersi, `w1257656651` Pertiwi, `w1268396177` Jl. Kranji — yang tidak memotong way waterway di ekstrak OSM lokal sehingga tidak masuk `waterBridges`.)*
- **LandPolys (`90`)**: `commercial=26`, `park=23`, `residential=18`, `green=13`, `forest=6`, `agricultural=3`, `water=1` (`w195070224`, `443 m²`).
- **Rel aktif (`rails = 0`)**.
- **Penyaringan data lama (*lifecycle-filtered*) — tepat dilaporkan per wilayah**:
  - **Bangunan (`1` OSM + `1` Overture overlap tapak sama)**: `w1137973194` **`Bekas Stasiun Purwokerto Timur`** (`Kranji`, `[255.8, 339.1]`, `disused:railway=station`).
  - **Jalan**: `0` segmen.
  - **Rel nonaktif (`26` segmen)**: `4` segmen `Jalur Kereta Api Purwokerto–Wonosobo` (`disused`), `16` segmen rel `disused` tanpa nama (bekas emplasemen & jalur Pwt Timur), `1` segmen `Ex Rel Gudang PUSRI` (`disused`), dan `5` segmen `Eks PG Purwokerto Lori (Ex Suikerfabriek Purwokerto Lorry)` (`abandoned`).
  - **Stasiun node**: `0`.

---

## 2. Batas Tegas Bagian 1 vs Bagian 4 (Anti Tumpang Tindih!)

Secara poligon administratif HDX/BPS, kawasan Alun-alun jatuh di Kelurahan Sokanegara & Kranji (Kecamatan Purwokerto Timur). **NAMUN sesuai peta 5 bagian Paduka Raja (`AGENTS.md` §1), 6 landmark berikut adalah HAK MILIK BAGIAN 4 dan DILARANG disentuh/dikerjakan pada Bagian 1**:

1. **Alun-alun Purwokerto** (`w774902102`, `[-475.3, 37.8]`, Kel. Sokanegara) → **Bagian 4**
2. **Pendopo Si Panji & Kantor Bupati Banyumas** (`w190870205`, `[-475.8, -121.6]`, Kel. Sokanegara) → **Bagian 4**
3. **Masjid Agung Baitussalam** (`w193845415`, `[-574.8, 45.5]`, Kel. Sokanegara) → **Bagian 4**
4. **Rita SuperMall** (`w196614979`, `[-454.5, 185.0]`, Kel. Kranji) + jalan belakangnya → **Bagian 4**
5. **Menara Pandang Teratai** (`[-202.4, 812.7]`, Kel. Kranji) → **Bagian 4**
6. **Makam Ragasemangsang** persis di tengah pertigaan `Jl. Kabupaten × Jl. Ragasemangsang` (`[-350.8, -14.4]`, Kel. Sokanegara; `w189170975`/`w196047601` & `w189196128`) → **Bagian 4**

---

## 3. Daftar Landmark & Koridor Purwokerto Timur (Khusus Bagian 1)

Dari `117` bangunan bernama di `purwokerto-timur.json` di luar zona Bagian 4, fokus detailing Bagian 1 meliputi:

### 3.1 Tier A Utama — Kompleks GOR Satria (Kel. Purwokerto Lor)
- **Stadion Gelora Satria** (`w194870438`, `24.365 m²`), **Gedung Sasana Krida Raga (SKR) Satria** (`w850612421`, `4.582 m²`, GPS `H7P2+73C`), **Gerbang Utama Jl. Prof. Dr. Suharso** (`"GELORA SATRIA PURWOKERTO"`), 3 gedung olahraga kompleks tanpa nama OSM (`w190029792`, `w190030104`, `w190029222` → `UNKNOWN`), **Satria Beach Volleyball Arena** (`w190867771`), **2 Lapangan Tenis** (`w190867769`, `w190867773`), **3 poligon taman / Hutan Kota & Jogging Track** (`w190029934`, `w191323682`, `w194911687`), serta kantor sekitar (`PDAM Banyumas` `w190138730`, `PT Taspen` `w190138728`). Rincian lengkap ada di [gor-satria.md](file:///D:/PurwokertoMiniatur/docs/research/gor-satria.md).

### 3.2 Landmark & Fasilitas Publik Sekunder di Purwokerto Timur
- **Pusat Niaga, Pasar, & Kuliner Ikonik**: `Pasar Wage` (`w190144901`, `15.342 m²`, Purwokerto Wetan), `Living Plaza Purwokerto` (`w189797261`, `3.187 m²`, Jl. Jend. Sudirman No. 447), `Satria Plaza Blok A & B` (`w189649153`/`w189649152`), `Plaza Purwokerto` (`w190142874`), `Wisata Niaga` (`w195047915`), `Pasar Mersi` (`w1108055989`), `Roti Go` (`w195304831`, Jl. Jend. Sudirman No. 724, kuliner legendaris sejak 1898), kawasan `Kebon Dalem`, `Ruko Palma`, `Ruko Kranji Megah`, `Ruko Merdeka`, `Ruko Kodim`, `Ruko PJKA`, `Gramedia Gelora Indah` (Jl. Prof. Dr. Suharso No. 86, buka Nov 2024), `GOR FoodFest` (Jl. Prof. Dr. Suharso No. 88).
  - *Pengecualian tegas*: Merek **Gacoan** (Jl. Dr. Soeparno No. 99) dan **Dikichi** **tidak** dibuat signage-nya.
  - *Catatan perbatasan/status*: `Moro Purwokerto` (Jl. Perintis Kemerdekaan) sudah **tutup permanen sejak akhir 2023** akibat pailit dan pada 2024–2026 berstatus pembersihan/renovasi & penggunaan event temporer menunggu investor baru; `Aston Purwokerto` (Jl. Overste Isdiman No. 33) dan `RS Jatiwinangun`/`Hastinapura Convention Center` berada di zona perbatasan utara Purwokerto Timur–Purwokerto Utara (cek tapak batas sebelum menyentuh).
- **Hotel**: `Hotel Asri Baru`, `Dominic Hotel`, `COR Hotel Purwokerto`, `D'Ben Hotel Purwokerto`, `Hotel Roda Mas`, `Hotel Gunung Slamet`, `Halona Guest House`.
- **Kesehatan**: `RSU Hidayah Purwokerto` (`ov_51f7c713e3`, `2.628 m²`), `RSU Santa Elisabeth Purwokerto` (`w785085530`, `1.433 m²`, Jl. dr. Angka No. 40), `Rumah Sakit Paru-paru` (`w259490874`), `RSIA Bunda Arif` (`w876285927`), `Klinik PMI Purwokerto`, `Puskesmas Purwokerto Timur 2`, `Puskesmas Mersi`.
- **Pemerintahan & Publik**: `PT KAI Daop V` (`w195047913`, `2.337 m²`), `RRI Purwokerto` (`w195070727`), `Mall Pelayanan Publik (MPP) Kab. Banyumas` (`w851435810`), `Kompleks Bakorwil / Graha Bhakti Praja` (`w555079587` dkk. + `Lapangan Bakorwil`), `Kejaksaan Negeri Purwokerto` (`w851248609`), `BPS Kab. Banyumas` (`w1183647618`), `Satpas SIM Polres Banyumas`, `Dinas SDABM`, `GraPARI Purwokerto`, deretan bank (`Bank Jateng`, `BCA`, `Mandiri`, `BNI`, `BTN`, `Danamon`, `CIMB Niaga`), `PLN`.
- **Pendidikan, Ibadah, & Ruang Terbuka**: `MAN 2 Banyumas` (`ov_9ab10660d6`, `3.679 m²`), `SMK Bakti`, `MTsN 1 Banyumas`, `SMPN 8`, `GKI Martadireja` (`2.600 m²`, tinggi OSM `10,6 m`), `Gereja Santo Yusup` (`1.240 m²`, Jl. Kaliputih No. 2), `Kompleks GKJ` (`Gedung GKJ Baru` `15 m`, `Barat` `6 m`), `GKI Gatot Subroto`, `Masjid Jenderal Soedirman` (`w360158248`), `Masjid Darussalam`, `Masjid Ma'unatul Hakim`, `Lapangan Veteran` (`11.096 m²`), `Lapangan Brobahan` (`13.222 m²`), `Lapangan Bakorwil` (`2.662 m²`), `GOR Arca Mas`.

### 3.3 Koridor Jalan Utama Bagian 1
1. **`Jl. Prof. Dr. Soeharso`** (`tertiary`, 1 seg, 4 lajur) — koridor GOR Satria, kuliner, ruko, Sunmor/CFD, Gramedia Gelora Indah, GOR FoodFest.
2. **`Jl. Dr. Soeparno`** (`tertiary`, 1 seg + 3 gang) — koridor komersial Arcawinangun/GOR Satria menuju utara (tanpa signage Gacoan/Dikichi).
3. **`Jl. Jend. Sudirman` timur** (`primary`, 18 seg) — tulang punggung komersial kota: pertokoan, perbankan, PT KAI Daop V, RRI, Living Plaza, Roti Go, Pasar Wage.
4. **`Jl. Komisaris Bambang Suprapto (Kombas)`** (`primary`/`secondary`, 2 seg; DPU Ruas 401) — penghubung Simpang Kebondalem – Simpang Kaliputih/Martadireja, koridor pertokoan/batik/niaga.
5. **`Jl. Overste Isdiman (Ovis)`** (`secondary`, 1 seg; DPU Ruas 456) — penghubung padat Simpang Kebondalem – Simpang Aston/DKT menuju utara.
6. **Koridor pendukung Purwokerto Timur**: `Jl. Jend. Gatot Subroto` (`primary`/`secondary`, 8 seg), `Jl. Martadiredja` (`secondary`, 1 seg), `Jl. Gerilya–Soedirman` (`secondary`, 3 seg), `Jl. Kapten Pierre Tendean` (`secondary`, 3 seg), `Jl. Jend. Ahmad Yani` (`tertiary`, 6 seg), `Jl. Dr. Angka` (`tertiary`, 5 seg), `Jl. Gereja` (`tertiary`, 4 seg), `Jl. Kranji` (`residential`, 5 seg).

---

## 4. Tabel Lengkap Referensi Visual & Sumber 2022–2026

> **Catatan transparansi sumber**: Tautan mentah `search_web` berupa *grounding redirect* sementara (bukan URL kanonik langsung) dan tidak membuka berkas foto resolusi penuh / ubin Street View secara langsung; oleh karena itu dicantumkan domain outlet resmi + tanggal/tahun terverifikasi, serta URL kanonik penuh untuk rujukan langsung yang telah diverifikasi (`openstreetmap.org/way/...` & `dpubanyumas.anindyakarya.co.id/jembatan/detail/450`). Semua bagian/warna/sisi yang tidak tercakup bukti eksplisit dicatat di Bagian 5 (`UNKNOWN`).

| No | Lokasi / Koridor | Sumber / Outlet & URL | Tanggal / Tahun | Sudut / Sisi | Fakta Visual & Arsitektural Terverifikasi |
| --- | --- | --- | --- | --- | --- |
| 1 | **GOR Satria — Gerbang Utama Jl. Prof. Dr. Suharso** | Lemon8 (`lemon8-app.com`), Kompasiana (`kompasiana.com`), Disway (`disway.id`) | 2024–2026 | Depan / Barat (dari Jl. Suharso, siang & malam) | Gerbang gapura lebar terbuka (pasca pelebaran barat akhir 2019); warna dominan **oranye dan putih**; tulisan papan nama terang **"GELORA SATRIA PURWOKERTO"**; pepohonan rindang tepi jalan. |
| 2 | **GOR Satria — Stadion Gelora Satria** (`w194870438`) | Viva (`viva.co.id`), Suara Merdeka (`suaramerdeka.com`), RRI (`rri.co.id`), Detik (`detik.com`), Tribunnews (`tribunnews.com`), Antara (`antaranews.com`), YouTube (`youtube.com`) | Sep 2024 – 2026 | Dalam tribun, oblique, & udara/drone | Atap permanen **hanya di Tribun Barat (VVIP/VIP)**; Tribun Timur/Utara/Selatan **terbuka tanpa atap**; kursi *single seat* **merah & biru** (Barat, Timur, sebagian Selatan); lapangan rumput hijau; lintasan lari **gravel/tanah kusam** (belum tartan). |
| 3 | **GOR Satria — Gedung Sasana Krida Raga** (`w850612421`) | UKRI (`ukri.ac.id`), UNDIP (`undip.ac.id`), UII (`uii.ac.id`), Toponavi (`toponavi.com`), Trip.com (`trip.com`), Pemkab Banyumas (`banyumaskab.go.id`) | 2022–2026 | Massa & sistem atap/fasad | Massa hall persegi panjang bentang lebar (`88,4 × 65,7 m`, GPS `H7P2+73C`); atap rangka ruang (*space frame*) bioklimatik tropis, dak beton kantilever, *skylight*, kisi ventilasi atas (*clerestory*) di atas dinding masif bawah-tengah. |
| 4 | **Koridor Jl. Prof. Dr. Suharso (Gramedia Gelora Indah & GOR FoodFest)** | UMP (`ump.ac.id`), Pikiran Rakyat (`pikiran-rakyat.com`), Disway (`disway.id`), Pemkab Banyumas (`banyumaskab.go.id`) | Nov 2024 – 2026 | Depan koridor jalan | **Gramedia Gelora Indah** (No. 86, buka Nov 2024): bangunan *stand-alone* bernuansa **dominan putih** + parkir luas; **GOR FoodFest** (No. 88): *food court* terbuka; deretan ruko kuliner & pepohonan rindang tepi jalan. |
| 5 | **Pasar Wage** (`w190144901`, Jl. Jend. Sudirman) | Antara (`antaranews.com`), Pemkab Banyumas (`banyumaskab.go.id`), Jatengprov (`jatengprov.go.id`), Disway (`disway.id`), Orbit News (`orbit-news.com`), Tribunnews (`tribunnews.com`) | 2023–2026 | Tampak selatan (Jl. Sudirman) & blok pasar | Pasar tradisional besar bertingkat (lantai 2 bekas kebakaran 2020 dalam agenda perbaikan); sisi selatan menghadap Jl. Jend. Sudirman sedang dalam program penataan wajah & rencana gerbang baru menghadap jalan protokol serta penertiban PKL. |
| 6 | **Living Plaza Purwokerto** (`w189797261`, Jl. Jend. Sudirman No. 447) | Banyumas24Jam (`banyumas24jam.com`), Pemkab Banyumas (`banyumaskab.go.id`), Colorbond (`colorbond.id`), Wikipedia (`wikipedia.org`) | 2022–2026 | Fasad depan Jl. Sudirman | Gedung ritel modern minimalis selubung baja lapis warna bergaris tegas; signage terang menghadap Jl. Sudirman (Kawan Lama Group: Living Plaza, Informa, eks-Ace/rebrand AZKO 2025 — status papan nama terbaru 2026 `UNKNOWN`, Chatime, KFC). |
| 7 | **Roti Go Purwokerto** (`w195304831`, Jl. Jend. Sudirman No. 724) | Lemon8 (`lemon8-app.com`), Pemkab Banyumas (`banyumaskab.go.id`), Mister Aladin (`misteraladin.com`), Arif Setiawan (`arifsetiawan.com`) | 2022–2026 | Fasad depan Jl. Sudirman | Bangunan toko kolonial/klasik sederhana terawat mempertahankan bentuk asli; papan nama berlatar **merah** bertuliskan **"ROTI GO SEJAK 1898"** / **"Roti GO Purwokerto"**. |
| 8 | **Koridor Jl. Kombas, Jl. Ovis, & Jl. Dr. Soeparno** | DPU Banyumas (`dpubanyumas.anindyakarya.co.id`, Ruas 401 & 456), Pemkab Banyumas (`banyumaskab.go.id`), Indie Banyumas (`indiebanyumas.com`), YouTube street tour (`youtube.com`) | 2023–2026 | Koridor jalan / stripmap | Jl. Kombas: pertokoan/batik padat & papan reklame (Simpang Kebondalem – Kaliputih); Kebondalem: kawasan niaga bersejarah, aset eks-Metro diserahkan 2025–2026 untuk rencana revitalisasi; Jl. Ovis: koridor bisnis & kuliner padat menuju utara; Jl. Dr. Soeparno: koridor kuliner & penghubung kampus. |
| 9 | **Gereja Katolik Santo Yosep / Yusup** (`Jl. Kaliputih No. 2`) | Wikipedia (`wikipedia.org`), STT Cirebon (`sttcirebon.ac.id`), Jadwal Misa (`jadwal-misa.info`) | 2022–2026 | Fasad depan & atap | Arsitektur kolonial/transisi tropis paruh kedua abad ke-20, dinding luar cat **putih bersih**, bukaan jendela kayu simetris, atap **perisai/pelana klasik tropis**. |
| 10 | **RSU Santa Elisabeth** (`w785085530`, Jl. dr. Angka No. 40) & **GKI Martadireja** (`Jl. Martadireja No. 1`) | Historical Hospitals (`historicalhospitals.com`), Kemenkes (`kemkes.go.id`), GKI Martadireja (`gkimartadireja.org`), GKISW Jateng (`gkiswjateng.org`) | 2022–2026 | Fasad & fungsi | RSU St. Elisabeth: gedung rumah sakit modern (pindah gedung baru sejak 2012) dinding terang; GKI Martadireja: gedung gereja modern `2.600 m²` (`h = 10,6 m` dari `osm:levels`). Detail warna eksak tetap `UNKNOWN`. |
| 11 | **Trans Banyumas (Koridor & Halte Purwokerto Timur)** | Kompas (`kompas.com`), Detik (`detik.com`), Pemkab Banyumas (`banyumaskab.go.id`), Kemenhub (`kemenhub.go.id`), ResearchGate (`researchgate.net`), Wisata Purwokerto (`wisatapurwokerto.com`), Indie Banyumas (`indiebanyumas.com`) | 2022–2026 (termasuk penyesuaian Koridor 4 per 1 Jan 2026) | Koridor & desain shelter | Melayani **Terminal/Halte Kebondalem** & **Halte Pasar Wage** (Koridor 3A/3B; Koridor 4 per 1 Jan 2026 lewat Pasar Wage); bus bertema **Bawor**; halte bervariasi antara shelter rangka baja berkanopi melengkung/datar miring dengan atribut Teman Bus oranye/biru dan titik TPB tiang rambu. |
| 12 | **Jembatan Kali Kranji — Jl. Jend. Sudirman** (`w189172332`) | DPU Banyumas (`dpubanyumas.anindyakarya.co.id/jembatan/detail/450`), OSM (`w189172332` / `w194063072`) | 12 Des 2022 (foto DPU) & OSM 2026 | Jembatan arteri | Kode `KB.33.002.343.06`, `4 lajur`, lebar `15,8 m`, panjang tercatat `19,8 m`, **2 bentang**, gelagar komposit & lantai pelat beton. |

---

## 5. Daftar Lengkap `UNKNOWN` Eksplisit (Bagian 1 — Purwokerto Timur)

Seluruh butir berikut **belum memiliki bukti foto langsung 2022–2026 yang terverifikasi** sehingga **dilarang dikarang** pada tahap implementasi:

1. **Kompleks GOR Satria**:
   - Tinggi eksak (m) kanopi Tribun Barat, warna eksak lembaran atap dari udara, jumlah persis undakan tribun, tampak luar/belakang dinding Stadion Satria, jumlah & posisi pasti menara lampu sorot (*floodlight*), dan desain papan skor.
   - Warna cat eksak dinding & atap 2024–2026, bentuk kanopi masuk, sisi belakang, serta papan nama fasad **Gedung Sasana Krida Raga (`w850612421`)**.
   - Identitas/fungsi, bentuk atap, dan warna dinding 3 gedung olahraga tanpa nama OSM (`w190029792`, `w190030104`, `w190029222`).
   - Dimensi eksak gapura utama Jl. Prof. Dr. Suharso, kondisi gerbang timur, koordinat eksak papan panjat tebing & sirkuit sepatu roda, serta tata marka parkir.
2. **Landmark Sekunder Purwokerto Timur**:
   - **Pasar Wage (`w190144901`)**: warna cat fasad eksak 2025–2026, kondisi visual aktual lantai 2 & sisi belakang/atap dari foto udara, dan progres fisik gerbang selatan Jl. Sudirman pada 2026.
   - **Living Plaza (`w189797261`)**: warna aksen selubung fasad eksak, tampak samping/belakang, dan bentuk atap.
   - **RSU Santa Elisabeth, RSU Hidayah, RS Paru-paru, RSIA Bunda Arif**: warna cat fasad eksak 2022–2026, bentuk atap, dan tampak sisi belakang.
   - **PT KAI Daop V, RRI Purwokerto, MPP Banyumas, Kompleks Bakorwil/Graha Bhakti Praja, Satria Plaza Blok A & B, Plaza Purwokerto, Kebon Dalem**: warna fasad terbaru, bentuk atap eksak, tampak belakang, dan teks signage 3D persis.
   - **GKI Martadireja, Kompleks GKJ, Masjid Jenderal Soedirman (`w360158248`)**: foto tampak semua sisi & warna atap eksak (catatan: hasil web search mengenai Masjid Jenderal Besar Soedirman merujuk ke Jl. Gatot Subroto / Sokanegara, perlu verifikasi kecocokan langsung terhadap `w360158248` sebelum pemodelan khusus).
3. **Koridor Komersial & Penyewa**:
   - Identitas penyewa & signage spesifik per ruko di sepanjang Jl. Prof. Dr. Suharso, Jl. Dr. Soeparno, Jl. Jend. Sudirman Timur, Jl. Kombas, dan Jl. Overste Isdiman (selain yang terverifikasi tag OSM/sumber resmi) berstatus **`UNKNOWN`** — gunakan diferensiasi tipologi arsitektur ruko prosedural (kanopi, lantai dasar berjendela/pintu 3D, lantai atas, variasi atap/warna) **tanpa** menempel merek fiktif maupun stiker datar.
4. **Transportasi & Infrastruktur**:
   - **Halte Trans Banyumas**: `0` node `bus_stop` di ekstrak OSM lokal; koordinat titik persis (XZ) serta tipe fisik tiap halte (shelter bertutup vs tiang TPB) di Pasar Wage, Kebondalem, Jl. Sudirman Timur, dan sekitar GOR Satria berstatus **`UNKNOWN`** di data lokal (hanya boleh dipasang jika koordinat terverifikasi).
   - **15 jembatan sungai lain di luar `w189172332`**, kedalaman/debit/material tebing & tanggul eksak Kali Kranji dan 12 alur lain: **`UNKNOWN`** (memakai profil jembatan & tanggul prosedural sesuai tag OSM).
   - **Gang sempit permukiman di luar OSM**: **`UNKNOWN`** / gap data OSM mentah (dilarang mengarang gang baru).

---

## 6. Rencana Detailing Bagian 1 (6 Skala Ruang — Siap Review Paduka Raja)

Berdasarkan audit gap `@pwt-timur-data` (#15) dan riset visual di atas, berikut rencana detailing khusus **Bagian 1 (Purwokerto Timur)** yang akan dikerjakan setelah disetujui Paduka Raja (tanpa menyentuh 6 landmark Bagian 4 dan tanpa mengurangi `19.662` bangunan maupun `1.242` segmen jalan/gang):

1. **Skala 1 — Objek (GOR Satria & Tipologi Bangunan Purwokerto Timur)**:
   - **Tier A Stadion Gelora Satria (`w194870438`)**: tingkatkan dinding luar dari tabung krem polos menjadi fasad stadion berartikulasi (kolom/buttress ritmis, gerbang masuk penonton menjorok ≥0,45 m, kisi/jendela 3D di bawah tribun barat), sambil mempertahankan kanopi **khusus Tribun Barat**, *single seat* **merah-biru**, dan lintasan **gravel**.
   - **Tier A Gedung Sasana Krida Raga (`w850612421`)**: ubah dari kotak `residential` menjadi gedung olahraga bentang lebar beratap *space-frame* / kantilever + *skylight* + kisi ventilasi *clerestory* menjorok ≥0,45 m.
   - **Variasi atap (`gable`/`hip`/`flat`) & dinding di `19.662` bangunan Pwt Timur**: perbaiki ketiadaan atap pelana (`gable = 0` saat ini) dan monotoninya warna atap/dinding secara deterministik ber-seed; bedakan jelas **ruko koridor komersial** (`Jl. Suharso`, `Jl. Soeparno`, `Jl. Sudirman timur`, `Jl. Kombas`, `Jl. Ovis`) dengan **permukiman** (fasad lantai dasar toko + kanopi + pintu/jendela 3D menonjol/menjorok, massa lebih menonjol di koridor komersial), serta perbaiki penanganan visual anomali OSM `w867542264` (`running field` di Mersi) tanpa mengubah data mentah.
   - **Landmark sekunder**: bedakan massa gedung publik/niaga besar terverifikasi (`Pasar Wage`, `Living Plaza`, `Roti Go` papan merah 3D `"ROTI GO SEJAK 1898"`, `Gereja Santo Yusup` dinding putih atap perisai/pelana) secara proporsional sesuai tapak OSM tanpa mengarang bagian `UNKNOWN`.
2. **Skala 2 — Persil**:
   - Tambahkan **Gerbang Utama GOR Satria** di Jl. Prof. Dr. Suharso (warna oranye-putih + huruf timbul 3D `"GELORA SATRIA PURWOKERTO"`), apron, kantong parkir kompleks, pos jaga sederhana, dan setback persil gedung besar di koridor utama.
3. **Skala 3 — Lingkungan (Nol Tanah Krem Kosong, Marka, Pejalan Kaki, Vegetasi)**:
   - Pastikan area parkir dan lahan terbuka GOR Satria / Purwokerto Timur memakai perkerasan aspal/paving/rumput/pekarangan nyata (menghilangkan kesan patch krem polos `#b0aa9c`).
   - Tambahkan **zebra cross**, marka tepi/stop line nyata di persimpangan utama Purwokerto Timur (`Jl. Prof. Dr. Suharso` depan GOR Satria, `Jl. Jend. Sudirman` timur / Pasar Wage, Simpang Kebondalem / Kombas / Ovis) serta **pejalan kaki** di sekitar GOR Satria dan koridor komersial (saat ini `0` zebra cross & `0` pejalan kaki di Pwt Timur).
   - Perkaya **pepohonan rapat beragam ukuran/tajuk** di pekarangan, tepi jalan protokol, dan **taman / Hutan Kota / jalur jogging GOR Satria** (persempit kotak eksklusi pohon GOR Satria agar zona hijau `w190029934`, `w191323682`, `w194911687` terisi pepohonan rindang nyata).
4. **Skala 4 — Kompleks**:
   - Rangkai relasi terpadu **Kompleks GOR Satria**: Stadion (`w194870438`) ↔ Sasana Krida Raga (`w850612421`) ↔ 3 gedung olahraga (`w190029792`/`w190030104`/`w190029222`) ↔ Voli Pantai (`w190867771`) & Lapangan Tenis (`w190867769`/`w190867773`) ↔ Taman/Hutan Kota ↔ Parkir & Gerbang Jl. Prof. Dr. Suharso.
5. **Skala 5 — Koridor & Jaringan**:
   - Pertahankan **seluruh `1.242` segmen jalan & gang** tampil di semua tingkat zoom; perbaiki bug minor `r.underground` di `district-builder.js` untuk `w580387002` (Pasar Wage).
   - Perluas simulasi arus kendaraan di `pilot-streetscape.js` agar mencakup koridor penting `tertiary` Purwokerto Timur (`Jl. Prof. Dr. Soeharso` & `Jl. Dr. Soeparno`), bukan hanya `48` poliline terpanjang `primary`/`secondary`.
   - Pertahankan **`13` sungai terpotong di bawah elevasi tanah** dan **`16` jembatan OSM** ber-dek, pagar, & tiang (`0` `unknownWaterCrossings`), serta **`0` rel nonaktif** (26 rel `disused`/`abandoned` + `Bekas Stasiun Purwokerto Timur` tetap tersaring bersih).
6. **Skala 6 — Distrik**:
   - Pertahankan elevasi Copernicus DEM (`65,0–98,7 m`) dan latar **Gunung Slamet** di utara; tegaskan tata bahasa distrik Purwokerto Timur (pusat olahraga GOR Satria di utara-tengah + koridor niaga Sudirman/Kombas/Ovis/Pasar Wage + permukiman/perumahan Arcawinangun–Mersi–Purwokerto Wetan) **tanpa menyentuh satu pun dari 6 landmark Bagian 4**, tetap ringan untuk ASUS Vivobook Go 14 RAM 8 GB (mode default `ilustrasi`), deterministik (nol `Math.random`), dan nol kunci shader patch literal baru.
