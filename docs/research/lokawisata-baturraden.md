# Riset Tier A — Lokawisata Baturraden & Kebun Raya Baturraden

Tanggal riset: `2026-12-25`
Wilayah: `Baturraden` (Kec. Baturraden, Kab. Banyumas; kaki selatan **Gunung Slamet**)
Status provenance kompleks: **`verified`** (nama, koordinat OSM & resmi, elevasi Copernicus DEM, luas, daftar fasilitas utama)

---

## Tahap 1 — Atlas OSM Lokal & Indeks Dunia (`public/data/world-index.json`, `public/data/districts/baturraden.json`)

- **Statistik wilayah Baturraden** (`world-index.json`, `compiledAt: 2026-12-25T10:08:00.615Z`):
  - `kind`: `kecamatan`, `adminLevel`: `6/7`, `villageCount`: `12`
  - `boundarySource`: HDX/BPS/Kemendagri (`id3302200_baturraden.geojson`, CC BY-IGO)
  - `areaKm2`: **`46,1 km²`**; `centroid`: **`[-1035.8, -12065.0]` m**
  - `elevation`: **`minM: 107.5`**, **`maxM: 3093.2`**, **`meanM: 473.4`** (Copernicus DEM via Open-Meteo — **wajib tidak didatarkan**, naik tajam ke lereng Gunung Slamet!)
  - `counts`: `roads: 977`, `rails: 3`, `waterways: 61`, `landPolys: 104`, **`buildings: 16917`**, `namedPoints: 0`
- **Landmark terverifikasi di `world-index.json` (`verifiedLandmarks`)**:
  - **`w988461595` — `Lokawisata Baturraden`**: `lon 109.22778, lat -7.3123` → proyeksi dunia **`XZ [-735.4, -12361.7]` m**, **`elevationM: 664.0 m`**, `provenance: verified`.
  - **`w916796106` — `Kebun Raya Baturraden`**: `lon 109.23116, lat -7.30555` → proyeksi dunia **`XZ [-362.4, -13108.5]` m**, **`elevationM: 796.1 m`**, `provenance: verified`.
  - **`n5963919037` — `Gunung Slamet`** (latar utara wajib sejak v0.1): `lon 109.21497, lat -7.24147` → proyeksi dunia **`XZ [-2149.7, -20194.2]` m**, DEM **`3398.9 m`** (`elevationM` landmark `3335.1 m`; tinggi resmi puncak **`3428 m`**), `provenance: verified`.
- **Jaringan jalan utama terpetakan di `baturraden.json`**:
  - **`w188865803` — `Jalan Raya Baturraden`** (`secondary`, `8.5 m`): koridor pendakian selatan–utara dari Purwokerto Utara menuju Baturraden.
  - **`w191892811` — `Jalan Raya Baturaden`** (`tertiary`, `6.5 m`): mendekati gerbang Lokawisata (`[-619.2, -11720.2]` → `[-555.3, -12154.1]`).
  - **`w50988470` — `Jalan Pariwisata Baturaden`** (`secondary`, `8.5 m`, `[-492.3, -11985.1]` → `[-415.7, -12071.8]`).
  - **`w188866575`** (`service`, `3 m`): *loop* akses/drop-off tepat di gerbang Lokawisata (`[-555.3, -12154.1]` → `[-557.3, -12313.6]` → `[-489.9, -12077.3]`), terhubung ke **`w188866191`** (`tertiary`, `6.5 m`).
  - **`w191892810`** (`secondary`, `8.5 m`): jalur berkelok menanjak ke timur dari `[-232.7, -12266.6]` → `[295.6, -12429.5]` ke arah Wanawisata / Kemutug Lor / Kebun Raya.
  - **`w194727397` — `Jalan Raya Desa Kemutug Lor`** (`tertiary`, `6.5 m`): koridor naik dari selatan menuju area Kebun Raya.
  - **`w191545751` — `Jalan Raya Baturaden Barat`** (`tertiary`, `6.5 m`): koridor barat menuju Desa Ketenger & New Small World.
- **Koordinat pembanding publik**:
  - **Kebun Raya Baturraden** (`kebunrayabaturraden.id`): **`-7.304173, 109.230511`** → **`XZ [-434.2, -13260.8]` m** (~`168 m` barat-laut dari centroid OSM `w916796106`, berada di dalam kawasan 143,5 ha).
  - **Koridor pemandian air panas belerang (Pancuran Pitu/Telu)** (`maptons.com`): **`-7.3109, 109.2204`** → **`XZ [-1550.3, -12517.0]` m** (~`830 m` barat Lokawisata `w988461595`). *Catatan:* jarak **Pancuran Telu** dari gerbang utama Lokawisata tercatat hanya ~`500 m` (`infopurwokerto.com`), sehingga titik `maptons.com` kemungkinan lebih dekat ke sisi **Pancuran Pitu / Ketenger** — posisi eksak Pancuran Telu tetap ditandai `UNKNOWN` di bawah.

---

## Tahap 2 & 3 — Bukti Publik & Sumber Web (`2026-12-25`)

### A. Lokawisata Baturraden (Pengelola: BLUD UPT Lokawisata Baturraden, Dinporabudpar Banyumas)
- **Luas & elevasi**: sekitar **`16,8 ha`** (`publikbanten.com`), ketinggian **`640–750 mdpl`** (`detik.com`, selaras dengan DEM lokal **`664 m`** di `w988461595`).
- **Status pembaruan 2024–2026**:
  - Dikelola oleh **BLUD UPT Lokawisata Baturraden** (`bpk.go.id`, `beritasatu.com`, `indiebanyumas.com`).
  - Revitalisasi difokuskan pada penataan alur gerbang/plaza ramah pedestrian, perbaikan ornamen/air mancur, dan penambahan wahana **Taman Teratai** (kolam-kolam bunga teratai + gazebo untuk relaksasi & spot foto; `orbit-news.com`, `rri.co.id`).
- **Gerbang, plaza, parkir & palet warna**:
  - **Gerbang utama & plaza depan**: ditata terbuka dan *pedestrian-friendly* dengan *guiding block* dan *ramp* (`traveloka.com`), dilengkapi loket tiket terpadu & papan nama **`LOKAWISATA BATURRADEN` huruf 3D besar** berlatar kontras.
  - **Palet material & warna**: didominasi **earth tone / natural** — batu alam abu-abu, cokelat kayu, struktur besi terbuka, berpadu hijau hutan pegunungan (`salsawisata.com`).
  - **Area parkir**: terbagi beberapa kantong (parkir bawah Dishub, area kerja sama BLUD, dan lahan instansi terkait) untuk motor, mobil, dan bus pariwisata (`disway.id`, `banyumaskab.go.id`, `traveloka.com`).
- **Elemen & wahana terverifikasi di dalam kompleks**:
  1. **Teater Alam (Pesawat Fokker F-28)**: bekas badan pesawat **Garuda Indonesia Fokker 28** di lahan ~`600 m²` dekat area pintu masuk/gerbang, bertuliskan *Teater Alam Baturraden* untuk pemutaran film edukasi (`banyumaskab.go.id`, `kompasiana.com`, `pikiran-rakyat.com`, `detik.com`).
  2. **Danau buatan & air mancur** (wahana sepeda air) serta **kolam renang & waterpark** air mata air pegunungan dan kolam rendam air hangat belerang (`traveloka.com`, `popbela.com`, `kompas.com`).
  3. **Curug Gumawang**: air terjun alami setinggi **`±25 m`** di dalam kawasan (`banyumaskab.go.id`, `liputan6.com`).
  4. **Jembatan Merah**: jembatan besi penyeberangan berwarna **merah** melintang di atas Sungai Gumawang (`scribd.com`, `wikipedia.org`).
  5. **Taman Teratai** (wahana baru: kolam kecil + gazebo), gazebo/pendopo istirahat, panggung hiburan/pertunjukan seni (calung Banyumasan), patung khas (Bawor & Lengger), pusat kuliner & musala (`orbit-news.com`, `rri.co.id`, `traveloka.com`, `insiden24.com`).
  6. **Pancuran Telu (Pancuran Tiga)**: pemandian air panas alami belerang dengan **3 pancuran** (±`500 m` dari gerbang utama Lokawisata, masuk desa Karangmangu / koridor Kalipagu-Ketenger). Airnya jernih namun membentuk endapan mineral **kuning hingga kuning kecokelatan/keemasan** pada tebing/bebatuan; terhubung jalur alam ke formasi endapan belerang **Gua/Tebing Selirang** (`banyumaskab.go.id`, `infopurwokerto.com`, `goersapp.com`, `atourin.com`).

### B. Kebun Raya Baturraden (Pengelola: Pemprov Jateng / DLHK / Balai Kebun Raya & BRIDA Jateng)
- **Alamat**: Jl. Pancurantujuh – Wanawisata Baturraden, Desa Kemutug Lor, Kec. Baturraden (`kebunrayabaturraden.id`).
- **Luas & elevasi**: sekitar **`143,5 ha`** menyatu dengan hutan lindung (`wikipedia.org`, `heriakhmadi.com`, `astra-daihatsu.id`), pada ketinggian **`~702–1.200 mdpl`** (`traveloka.com`, `wikipedia.org`, selaras DEM lokal **`796.1 m`** di `w916796106`).
- **Vegetasi hutan dominan (wajib tiga lapis, bukan lahan kosong)**:
  - **Pinus (*Pinus merkusii*)**, **Damar (*Agathis borneensis*)**, **Rasamala (*Altingia excelsa*)**, ditambah sisipan rotan & tumbuhan bawah hutan pegunungan Jawa (`wikipedia.org`).
- **Bangunan & zona tematik terverifikasi**:
  1. **Gedung Putih (*White House*)**: gedung kantor pengelola/tata usaha sekaligus pusat informasi & *viewing deck* yang mencolok di tengah hutan karena seluruh eksteriornya **putih bersih**, berpilar tinggi, berpadu rumah kaca konservasi (`youtube.com`, `heriakhmadi.com`).
  2. **Rumah Kaca (*Greenhouse*) & Taman Anggrek**: struktur rangka besi/baja ringan gelap dengan penutup kaca/*polycarbonate* transparan, atap lengkung atau pelana ganda, menampung koleksi anggrek pegunungan & *Nepenthes* (`traveloka.com`, `kebunrayabaturraden.id`, `banyumaskab.go.id`).
  3. **Joglo Kebun Raya**: bangunan pendopo/aula tradisional Jawa (atap **Joglo** berundak dengan *soko guru* kayu cokelat alami, atap genteng tanah liat/sirap) (`wikipedia.org`, `salsawisata.com`).
  4. **Taman Tematik & fasilitas alam**: **Taman Labirin** (pola pagar tanaman hias hijau), taman paku-pakuan, taman tanaman obat, jembatan kayu, area *camping ground/glamping*, serta curug mini (**Curug Beta, Curug Tengtung, Curug Kartam**) (`wikipedia.org`, `kebunraya.id`, `wisatapurwokerto.com`).

### C. Destinasi Tetangga Kontekstual (Di Koridor Kecamatan Baturraden)
- **Taman Botani Baturraden** (area atas dekat Bukit Bintang, dikelola BLUD Pemkab): 4 *greenhouse* (anggrek, kaktus, bonsai, bromelia) + jembatan kaca (`banyumaskab.go.id`, `kompas.com`, `detik.com`).
- **New Small World** (Jl. Raya Baturraden Barat No. 270, Desa Ketenger): taman miniatur landmark dunia/Nusantara (`baturraden.id`, `jatengprov.go.id`). *Catatan:* jangan mencampurnya ke dalam tapak Lokawisata `w988461595`.

---

## Ringkasan Cetak Biru 3D (Berbasis Bukti)
1. **Topografi & latar utara**: ikuti permukaan Copernicus DEM penuh (`664 m` di Lokawisata → `796 m` di Kebun Raya → naik ke puncak **Gunung Slamet `3398,9–3428 m`** di `XZ [-2149.7, -20194.2]`), **tidak boleh didatarkan**.
2. **Lokawisata Baturraden (`XZ [-735.4, -12361.7]`, ~16,8 ha)**:
   - Hubungkan gerbang utama tepat ke *loop* `w188866575` / ujung `Jalan Raya Baturaden` (`w191892811`) dengan plaza batu alam ramah pedestrian dan **huruf channel 3D `LOKAWISATA BATURRADEN`** (palet natural abu-abu batu & cokelat kayu).
   - Susun teras bertingkat mengikuti kontur bukit: danau/kolam air mancur + kolam renang, **Jembatan Merah** melintang alur sungai (`waterways`), **Curug Gumawang ±25 m**, **Taman Teratai** (kolam + gazebo), badan pesawat **Fokker 28** (*Teater Alam*) dekat area masuk, dan klaster gazebo/pendopo kayu.
   - Beri semburat mineral kuning-keemasan pada zona tebing/bebatuan **Pancuran Telu** (~`500 m` dari gerbang).
3. **Kebun Raya Baturraden (`XZ [-362.4, -13108.5]` s.d. `[-434.2, -13260.8]`, ~143,5 ha)**:
   - **Hutan rapat tiga lapis** didominasi konifer/kanopi tinggi (**Pinus, Damar, Rasamala**) — bukan padang rumput kosong!
   - Bangunan ikonik: **Gedung Putih** (kantor pengelola putih bersih berpilar), **Joglo Kebun Raya** (kayu + genteng terakota), **Rumah Kaca** kaca/polycarbonate rangka gelap, dan **Taman Labirin** pagar tanaman hijau.

---

## Bagian `UNKNOWN` (Wajib Verifikasi Foto Satelit / Street View Sebelum Finalisasi Geometri)
- **UNKNOWN**: **Geometri arsitektur eksak gerbang utama Lokawisata Baturraden** (bentuk lengkung/atap, tinggi portal, lebar bentang, warna cat/huruf 3D terbaru 2024–2026, posisi tepat loket tiket & pos jaga relatif terhadap *loop* `w188866575`).
- **UNKNOWN**: **Layout terukur (posisi XY eksak di dalam poligon `w988461595`)** untuk masing-masing elemen: Fokker 28 (*Teater Alam*) — termasuk apakah pesawat masih beroperasi atau statis di 2026, kolam renang/waterpark, danau buatan, Jembatan Merah (bentang & tinggi), Curug Gumawang, Taman Teratai, panggung seni, dan patung Bawor/Lengger.
- **UNKNOWN**: **Koordinat eksak dan tapak bangunan Pancuran Telu** (terpisah dari koordinat umum `maptons.com` `-7.3109, 109.2204` yang berjarak ~`830 m` dari `w988461595`), serta detail atap/dinding bangunan loket atau bilik bilas Pancuran Telu.
- **UNKNOWN**: **Dimensi, jumlah lantai, bentuk atap, dan posisi eksak `Gedung Putih`**, **Joglo Kebun Raya**, **Rumah Kaca**, serta **Taman Labirin** di dalam poligon Kebun Raya Baturraden `w916796106` (termasuk detail gerbang masuk retribusi Kemutug Lor).
- **UNKNOWN**: **Batas resmi lahan parkir multi-instansi** (Dishub, BLUD, Korem, provinsi) serta tinggi dan sebaran pasti *greenhouse* di Taman Botani Baturraden.
- **UNKNOWN**: Poligon detail sungai **Sungai Gumawang** dan lokasi tepat jalur pejalan kaki/tangga bertingkat di lereng dalam `w988461595` (hanya jalan `w188866575` / `w191892811` / `w191892810` yang terverifikasi di `baturraden.json`).
