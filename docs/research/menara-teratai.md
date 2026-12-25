# Riset Tier A — Menara Pandang Teratai Purwokerto

Tanggal riset: `2026-12-25` (pembaruan riset kondisi terbaru 2024–2026)
Wilayah: `Purwokerto Timur` (Koridor Jalan Bung Karno — Kawasan Kota Baru Purwokerto)
Provenance: `verified` (OSM lokal koridor jalan + publikasi resmi Pemkab Banyumas/Wikipedia/media 2022–2026; rincian tak terlihat ditandai `UNKNOWN`)

---

## Tahap 1 — Atlas OSM Lokal (`data/raw/osm/`)
- Koridor **Jalan Bung Karno** (penghubung Jl. Jenderal Soedirman dan Jl. Gerilya) terpetakan jelas pada OSM (`w997599875`, `w997599877`, `w997599878` jembatan, `w1102522554`).
- Tapak poligon khusus Menara Pandang Teratai **belum memiliki poligon bernama** pada ekstrak OSM mentah lokal (`data/raw/osm/`).
- Koordinat publik terverifikasi (`mapcarta.com` / direktori geografis): **`-7.43145, 109.23261`** → proyeksi dunia PurwokertoSim **`XZ [-202.4, 812.7]` m**.

---

## Tahap 2 & 3 — Bukti Publik, Arsitektur & Kondisi Terkini (2024–2026)

### 1. Tinggi, Konsep & Struktur Utama
- **Diresmikan**: 27 April 2022, beroperasi aktif sebagai ikon pariwisata utama Banyumas hingga 2024–2026 (`banyumaskab.go.id`, `traveloka.com`).
- **Tinggi total**: **`114–117 m`** dari permukaan tanah (`banyumaskab.go.id`, `wikipedia.org`, `detik.com`, `kumparan.com`).
- **Bentuk arsitektur**: Berubah dari rancangan awal Gada Rujakpolo menjadi bentuk **kuncup/mekar bunga teratai** atas masukan budayawan lokal (Ahmad Tohari) dan akademisi (`wikipedia.org`, `jojoraharjo.com`).
- **Konstruksi & warna**: Memadukan **inti struktur beton bertulang** (*reinforced concrete core*) dengan **rangka baja struktural eksterior (*exposed white steel ribs/framework*)** berwarna **putih bersih** yang melengkung membentuk mahkota teratai di puncak, dilengkapi kaca observasi serta tata lampu **LED warna-warni dinamis** di malam hari (`uin-suka.ac.id`, `traveloka.com`, `kumparan.com`).
- **Jumlah kelopak mahkota**: **8 kelopak bunga teratai** yang sedang mekar (`rumahsyariahpurwokerto.com`).

### 2. Pembagian 5 Lantai & Dek Observasi (Filosofi Tiga Tingkatan)
- **Lantai 1 (Lantai Dasar / Podium — hubungan antarmanusia)**: Lobi penerima/loket, galeri komik sejarah Banyumasan, patung/diorama Bung Karno, area komersial/food corner, bioskop VR (`detik.com`, `scribd.com`, `wikipedia.org`, `indozone.id`).
- **Lantai 2 (hubungan manusia–alam)**: Kafe/coffee shop dan ruang multifungsi (`scribd.com`, `rumahsyariahpurwokerto.com`).
- **Lantai 3 (~70–80 m — transisi vertikal)**: Ruang observasi *indoor* dengan daya tarik utama **jembatan/dek lantai kaca transparan (*jembatan kaca*)** yang memungkinkan pengunjung melihat langsung ke bawah (`traveloka.com`, `kumparan.com`, `jojoraharjo.com`, `idxchannel.com`).
- **Lantai 4 (Gardu Pandang 360°)**: Area observasi *semi-outdoor* 360° yang dikelilingi **deretan pilar/kolom baja struktural vertikal simetris** mengikuti kurva kelopak teratai, pagar/jaring pengaman besi, serta fasilitas teleskop menghadap Kota Purwokerto dan Gunung Slamet (`uin-suka.ac.id`, `traveloka.com`).
- **Lantai 5 (Rooftop / Puncak Mahkota)**: Dek terbuka tertinggi tepat di dalam/bawah puncak mahkota **8 kelopak teratai** (`scribd.com`, `rumahsyariahpurwokerto.com`, `travelerien.com`).

### 3. Plaza & Konteks Kawasan Jalan Bung Karno
- Berdiri di kawasan pengembangan baru **Jalan Bung Karno** dengan plaza terbuka di sekeliling dasar menara, berdekatan dengan pusat kuliner **Madhang Maning Park**, gedung konvensi **Kusno Sosrodiharjo Convention Hall**, dan **danau retensi** kawasan (`wikipedia.org`, `kumparan.com`, `detik.com`).

---

## Koreksi Arsitektural Wajib vs Model v0.1 (`alun-alun-landmarks.js`)
1. **Integrasikan rusuk baja melengkung & 8 kelopak mahkota dengan dek Lantai 3–5**: Model v0.1 memakai silinder polos berbilah lurus dan 8 kerucut segitiga kaku (`ConeGeometry`) yang hanya mencuat terpisah di atas ketinggian `96 m`. Model perlu diperbaiki agar **8 rusuk/kelopak rangka baja putih melengkung menyatu memeluk zona observasi atas (Lantai 3 jembatan kaca ~75 m, Lantai 4 dek berkolom simetris, hingga Lantai 5 mahkota puncak 114–117 m)**.
2. **Artikulasi lantai observasi bertingkat (L3, L4, L5)**: Pisahkan secara jelas antara **dek kaca transparan Lantai 3**, **koridor dek semi-terbuka Lantai 4 berkolom baja melingkar**, dan **mahkota terbuka Lantai 5** — bukan satu tabung kaca tunggal.
3. **Podium 2 lantai & plaza Jl. Bung Karno**: Bentuk podium dasar 2 lantai dengan kaca masuk menjorok >= 0,45 m (mengganti silinder putih polos) serta plaza berteras yang terhubung rapi ke koridor Jl. Bung Karno.
4. **Pencahayaan malam/senja**: Pertahankan nuansa putih bersih pada siang hari, dengan aksen pendar LED lembut di mahkota saat mode senja/malam (`setDuskGlow`).

---

## Bagian `UNKNOWN` (dilarang mengarang detail tak terverifikasi)
- **UNKNOWN**: Diameter persis (meter) tapak podium Lantai 1–2, diameter eksak dek Lantai 3–5, serta ketinggian elevasi pasti (meter) masing-masing pelat lantai L2, L4, dan L5.
- **UNKNOWN**: Kurva geometris eksak (radius kelengkungan & ketebalan profil baja) tiap kelopak teratai dan penampang detail inti lift/ruang mesin di pusat puncak.
- **UNKNOWN**: Batas poligon resmi tapak menara, Madhang Maning Park, dan danau retensi dalam ekstrak OSM lokal (belum terpetakan sebagai poligon bernama di `data/raw/osm/`).

---

## Sumber Rujukan (diakses `2026-12-25`)
- Atlas OSM lokal: `data/raw/osm/` (koridor Jl. Bung Karno `w997599875`, `w997599877`, `w997599878`, `w1102522554`)
- Publikasi resmi & media: `banyumaskab.go.id`, `wikipedia.org`, `detik.com`, `traveloka.com`, `kumparan.com`, `uin-suka.ac.id`, `jojoraharjo.com`, `rumahsyariahpurwokerto.com`, `indozone.id`, `idxchannel.com`, `scribd.com`, `reddoorz.com`, `travelerien.com`, `mapcarta.com`
