# Riset Tier A — Jembatan Ir. Soekarno (Jembatan Lengkung Jalan Bung Karno)

Tanggal riset: `2026-12-28`
Wilayah: `Purwokerto Barat` / koridor penghubung `Purwokerto Timur` (`Jalan Bung Karno` melintasi `Kali Kranji`)
Provenance: `verified` (geometri & posisi dari atlas OSM lokal; rincian warna putih & lampu malam dari sumber berita publik 2022–2026; spesifikasi teknis mikro yang tidak terpublikasi ditandai `UNKNOWN`)

---

## Tahap 1 — Atlas OSM Lokal (`public/data/districts/`)
- **Segmen jembatan terverifikasi**: `w997599878` di `purwokerto-barat.json`
  - `highway=secondary`, `name="Jalan Bung Karno"`, `bridge=yes`, `width=8.5 m` (lebar permukaan termasuk trotoar `11.7 m`).
  - Titik ujung utara: `[-294.1, 707.1]` (bersambung langsung ke `w997599877` di `purwokerto-timur.json`).
  - Titik ujung selatan: `[-292.0, 726.3]` (bersambung langsung ke `w997599875` di `purwokerto-barat.json` yang melintas tepat di sisi barat Menara Pandang Teratai).
  - Titik tengah: `[-293.05, 716.7]`, panjang bentang OSM: **`19.315 m`**, sudut yaw: **`0.1089 rad`**.
- **Aliran sungai di bawah jembatan**: `w190866519` (`Kali Kranji`, `waterway=stream`, `w=3.5 m`), melintas tepat di bawah jembatan antara `[-286.0, 712.2]` dan `[-296.5, 715.2]`.
- **Jalan Bung Karno selatan lanjutan**: `w1102522554` di `purwokerto-selatan.json`.

---

## Tahap 2 & 3 — Bukti Publik (2022–2026) & Disambiguasi
- **Nama populer vs resmi**: Di media lokal & publikasi DPU Banyumas, jembatan ikonik di Jalan Bung Karno ini populer disebut **Jembatan Lengkung Jalan Bung Karno** (sering juga disebut *Jembatan Pelangi* karena sorotan lampu malamnya), sementara warga/konteks proyek juga merujuknya sebagai **Jembatan Ir. Soekarno**. *(Catatan disambiguasi: berbeda dengan Jembatan Ir. Soekarno berbentang 1.127 m di Manado, Sulawesi Utara.)*
- **Konteks kawasan**: Berada pada koridor baru Jalan Bung Karno (~2 km, lebar jalan rencana 15 m + pedestrian 2 m kanan-kiri pada segmen penuh), dekat Taman Edukasi Sumber Daya Air (TESDA), Madhang Maning Park, dan Menara Pandang Teratai.
- **Karakter visual terverifikasi**:
  - Struktur busur/lengkungan baja berwarna **putih bersih** yang melengkung di atas badan jalan menyerupai terowongan terbuka artistik (`tribunnews.com`, `kumparan.com`, `shutterstock.com`).
  - Pencahayaan malam LED/sorot bergradasi lembut (`disway.id`, `tribunnews.com`, `youtube.com`).

---

## Spesifikasi Model `landmark-jembatan-ir-soekarno`
Dibangun di `src/world/landmarks/alun-alun-landmarks.js` dan disambungkan ke `setDuskGlow(intensity)`:
- Terpusat persis di midpoint `w997599878` (`[-293.05, 716.7]`, yaw `0.1089 rad`).
- **7 rusuk baja lengkung setengah lingkaran putih** (`R = 8.6 m`, profil tabung `r = 0.28 m`, jarak antar rusuk `2.8 m` mencakup bentang `16.8 m` di atas dek `19.315 m`).
- **Ruang bebas vertikal (*overhead clearance*)**: di tepi terluar jalur kendaraan (`|x| = 4.25 m`), `sqrt(8.6^2 - 4.25^2) - 0.28 = 7.20 m` (di atas ambang `>= 5.8 m`), titik puncak tengah `8.32 m`. Kendaraan melintas bebas di bawahnya.
- **5 balok pengikat longitudinal baja putih** (`0°`, `±30°`, `±60°`) serta balok tepi longitudinal dan abutment/dinding sayap beton bertulang yang turun di bawah dasar Kali Kranji (`y = -2.4 m` relatif dek).
- **Pagar pengaman pejalan kaki** di kedua tepi trotoar (`|x| = 5.85 m`, bersih dari badan jalan `±4.25 m`).
- **Pita LED aksen lengkungan** (`soekarnoArchGlowMat`): halus saat siang, menyala lembut saat senja/malam lewat `setDuskGlow(nightAmt)`.
- **Plakat nama 3D** timbul `JEMBATAN IR. SOEKARNO` pada pedestal barat daya (bukan stiker PNG datar).

---

## Bagian `UNKNOWN`
- **UNKNOWN**: Jumlah eksak rusuk lengkung baja di lapangan, radius kelengkungan eksak dalam meter, serta profil detail sambungan baut/pengelasan baja (DPU Banyumas tidak mempublikasikan gambar kerja rinci).
- **UNKNOWN**: Tinggi pasti ruang bebas kendaraan yang tertulis pada rambu portal aktual dan detail bentuk abutment sisi timur/barat di luar foto permukaan.

---

## Sumber Rujukan (diakses `2026-12-28`)
- Atlas OSM lokal: `public/data/districts/purwokerto-barat.json` (`w997599878`, `w997599875`), `purwokerto-timur.json` (`w997599877`), `purwokerto-selatan.json` (`w1102522554`), Kali Kranji `w190866519`.
- Publikasi & berita: `banyumaskab.go.id`, `anindyakarya.co.id`, `tribunnews.com`, `kumparan.com`, `inews.id`, `disway.id`, `shutterstock.com`, `republika.co.id`, `suaramerdeka.com`.
