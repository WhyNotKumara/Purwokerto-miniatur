# Riset Tier A — GOR Satria Purwokerto (Stadion Gelora Satria & Sasana Krida Raga)

Tanggal riset: `2026-12-25` (pembaruan riset kondisi terbaru 2024–2026)
Wilayah: `Purwokerto Timur` (Jl. Prof. Dr. Suharso, Kelurahan Purwokerto Lor)
Provenance: `verified` (OSM lokal + publikasi Pemkab Banyumas/berita/arsip akademik 2024–2026; rincian tak terlihat ditandai `UNKNOWN`)

---

## Tahap 1 — Atlas OSM Lokal (`data/raw/osm/purwokerto-timur.raw.json`)
- **Stadion Gelora Satria (`Satria Stadium`)**: `w194870438`, `leisure=stadium`, `designation=Gelanggang Olahraga Satria`, pusat **`[1792.3, -898.2]` m** (`-7.41598, 109.25075`), dimensi bbox **`148,9 m × 204,9 m`**.
- Fasilitas terdekat yang terpetakan pada ekstrak OSM lokal: `w190866526` (`Satria Dirt Track`), `w190867771` (`Satria Beach Volleyball Arena`).
- Luas keseluruhan kompleks Gelanggang Olahraga (GOR) Satria ~**12 hektare**, mencakup stadion sepak bola utama, gedung serbaguna *indoor* (Sasana Krida Raga), hall beladiri, lapangan tenis/basket, panjat tebing, dan sirkuit sepatu roda/BMX (`ums.ac.id`, `scribd.com`, `banyumaskab.go.id`).

---

## Tahap 2 & 3 — Bukti Publik, Renovasi & Kondisi Terkini (2024–2026)

### 1. Stadion Gelora Satria (Renovasi 2024–2025)
- **Fungsi & kapasitas**: Kandang utama **Persibas Banyumas**; kapasitas penonton ~**14.000–15.000** penyesuaian kursi tunggal (secara historis/berdiri ~20.000) (`wikipedia.org`, `ums.ac.id`, `banyumas24jam.com`).
- **Atap tribun — HANYA SISI BARAT (VIP/VVIP) yang beratap**: Tribun utama di **sisi barat** (zona VVIP/VIP) dilengkapi konstruksi atap penutup permanen, sedangkan **tribun timur, utara, dan selatan berkonsep tribun beton terbuka tanpa atap** (`detik.com`, `kumparan.com`, `wikipedia.org`).
- **Renovasi Single Seat 2024–2025 (Rp 5 Miliar, mulai September 2024)**: Pemkab Banyumas memasang **kursi tunggal (*single seat*)** dengan kombinasi warna **merah dan biru** pada tribun VVIP, VIP, tribun barat, tribun timur, hingga sebagian tribun selatan, disertai pembenahan rumput lapangan (*Field of Play*) (`viva.co.id`, `suaramerdeka.com`).
- **Lintasan atletik (*running track*) — MASIH GRAVEL/TANAH BERPASIR**: Hingga liputan 2024–2025, lintasan lari mengelilingi lapangan sepak bola masih menggunakan material konvensional era 1990-an berupa **hamparan tanah/pasir (*gravel*)**, belum menggunakan lintasan sintetis tartan merah modern (revitalisasi menuju tartan masih dalam tahap usulan PAMI Banyumas & dinas terkait) (`tribunnews.com`, `disway.id`).

### 2. Gedung Sasana Krida Raga (SKR) Satria
- **Fungsi**: Gedung olahraga *indoor* dan serbaguna utama di dalam kompleks GOR Satria untuk kejuaraan bulu tangkis, voli, basket, futsal, karate, pameran, dan konvensi tingkat regional–nasional (`banyumaskab.go.id`, `metrojateng.com`, `rumahsyariahpurwokerto.com`).
- **Arsitektur & struktur atap**: Menggunakan pendekatan **arsitektur bioklimatik tropis** dengan **struktur bentang lebar rangka ruang (*space frame*)** tanpa kolom penengah masif, elemen atap dak beton kantilever bertumpu kolom & kabel baja, serta bukaan *skylight* dan ventilasi silang tinggi di bawah garis atap untuk kenyamanan termal dan pencahayaan alami (`ukri.ac.id`, `uii.ac.id`, `undip.ac.id`).

---

## Koreksi Arsitektural Wajib vs Model v0.1 (`alun-alun-landmarks.js`)
1. **Hapus atap tribun timur**: Model v0.1 memasang kanopi atap di kedua sisi (`barat -64` dan `timur +64`). Sesuai kondisi nyata, pertahankan **kanopi atap permanen hanya pada Tribun Barat (VIP/VVIP)** dan jadikan **Tribun Timur, Utara, serta Selatan sebagai tribun undak terbuka**.
2. **Tampilkan kursi tribun warna merah & biru (renovasi 2024–2025)**: Tambahkan geometri tribun bertingkat (*tiered concrete bowl*) di dalam dinding luar stadion dengan pita/blok warna kursi **merah dan biru** pada tribun barat, timur, dan sebagian selatan — menggantikan mangkuk silinder kosong v0.1.
3. **Koreksi material lintasan lari**: Ganti warna lintasan merah bata/tartan cerah (`#a84d38`) menjadi **warna tanah/kerikil (*gravel*) cokelat-abu kusam** sesuai kondisi eksisting 2024–2025.
4. **Sertakan konteks kompleks & Gedung Sasana Krida Raga**: Bila tapak OSM Gedung Sasana Krida Raga di kawasan GOR Satria teridentifikasi, tingkatkan dari bangunan prosedural generik menjadi gedung bentang lebar berstruktur *space-frame*/kantilever dengan ventilasi clerestory (selama koordinat tapak terverifikasi OSM, tanpa menebak posisi).

---

## Bagian `UNKNOWN` (dilarang mengarang detail tak terverifikasi)
- **UNKNOWN**: Tinggi pasti (meter) puncak kanopi Tribun Barat, warna cat eksak lembaran atap Tribun Barat, jumlah persis undakan (*rows*) tiap sektor tribun, serta letak/tinggi menara lampu sorot (*floodlight*) stadion.
- **UNKNOWN**: ID way OSM spesifik, dimensi eksak, dan warna atap terbaru **Gedung Sasana Krida Raga (SKR)** di dalam peta kompleks GOR Satria (harus diverifikasi dari ekstrak OSM lokal sebelum dimodelkan khusus).
- **UNKNOWN**: Detail tampak luar gerbang utama Jl. Prof. Dr. Suharso, papan signage 3D resmi "GOR SATRIA PURWOKERTO", dan tata letak ruang ganti/belakang tribun barat (belum diverifikasi lewat Street View langsung).

---

## Sumber Rujukan (diakses `2026-12-25`)
- Atlas OSM lokal: `data/raw/osm/purwokerto-timur.raw.json` (`w194870438`, `w190866526`, `w190867771`)
- Publikasi resmi, berita & akademik: `viva.co.id`, `suaramerdeka.com`, `tribunnews.com`, `disway.id`, `detik.com`, `kumparan.com`, `banyumaskab.go.id`, `wikipedia.org`, `ukri.ac.id`, `uii.ac.id`, `undip.ac.id`, `ums.ac.id`, `metrojateng.com`, `banyumas24jam.com`, `scribd.com`, `rumahsyariahpurwokerto.com`
