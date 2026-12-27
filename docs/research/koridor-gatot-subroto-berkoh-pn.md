# Riset Part 2 — Koridor Jl. Jenderal Gatot Subroto, Sekolah, Gereja, Tugu Pembangunan, Monumen Gatot Soebroto (Berkoh) & Pengadilan Negeri Purwokerto

Tanggal riset: `2026-12-27`
Wilayah: `Purwokerto Timur` & `Purwokerto Selatan`
Owner modul: `src/world/landmarks/civic-corridor-landmarks.js`
Catatan: Belum ada folder `bahan/` untuk Part 2; seluruh pemodelan memakai atlas OSM lokal + sumber publik 2022–2026 (hanya referensi fakta, nol tekstur foto, nol signage PNG datar). Seluruh rincian fasad/warna/finial yang belum terbukti foto ditandai **`UNKNOWN`**.

---

## A. Purwokerto Timur — Koridor Jl. Jenderal Gatot Subroto & Kompleks Kristen/Sekolah

1. **Tugu Pembangunan Purwokerto (`w1146029535`, pusat bundaran `[357.45, -264.45]`)**
   - Persimpangan Jl. Jenderal Gatot Subroto × Jl. Merdeka (`-7.421812, 109.237675`), radius dalam bundaran `11,41 m` (`w=11,5 m`, `primary`). Dibangun 1 Jan–1 Jun 1961 (Cagar Budaya Kab. Banyumas, relief Pancasila, tubuh obelisk putih dengan alas batu gelap).
   - **Catatan koreksi geometris:** Titik `356.7, -253.0` pada poligon OSM adalah simpul tepi utara jalan; pusat pulau bundaran aktual berada di **`[357.45, -264.45]`**. Alas model dibatasi `r <= 3,7 m` sehingga bebas dari badan jalan.
   - **UNKNOWN:** Tinggi pasti (meter) dan bentuk puncak/finial eksak (model memakai siluet obelisk polos tanpa mahkota karangan).
   - Sumber: `wikipedia.org`, `banyumaskab.go.id`, `suaramerdeka.com`, `inews.id`, `indozone.id`.

2. **GKI Gatot Subroto (`w868733420`, `[296.2, -248.7]`)**
   - Jl. Jend. Gatot Subroto No. 88 (berseberangan dengan SMAN 1 Purwokerto), satu-satunya gereja bertag `name="GKI Gatot Subroto"` & `amenity=place_of_worship` di koridor Gatot Subroto.
   - **UNKNOWN:** Warna cat fasad 2023–2026, bentuk/warna atap eksak, serta posisi/geometri salib atau menara.
   - Sumber: OSM lokal, `banyumas24jam.com`, `maptons.com`.

3. **Gereja Katedral Kristus Raja (`w1081304008`, `[-119.1, -442.3]`, Jl. Gereja No. 3)**
   - **Disambiguasi:** Berada di Jl. Gereja No. 3 (bukan tepat di badan Jl. Gatot Subroto). Arsitektur inkulturasi Jawa **Joglo Trajumas / Tikelan** (diresmikan 1988) dengan atap tajug 3 tingkat patah dan 4 kolom *soko guru*.
   - **UNKNOWN:** Tag `name` OSM kosong pada tapak bangunan; warna genteng, warna dinding luar eksak, serta geometri menara lonceng tetap `UNKNOWN`.
   - Sumber: `katedral-pwt.or.id`, OSM lokal (`w189195137` Jl. Gereja).

4. **Sekolah Koridor Jl. Gatot Subroto (tanpa tag `name` pada poligon bangunan OSM)**
   - **SMP Susteran (`w851198687`, `[-235.3, -281.1]`, No. 44):** Yayasan Santo Dominikus; dinding terang & atap genteng terakota umum. **UNKNOWN:** gerbang, signage eksak, jumlah lantai & tata letak sayap belakang.
   - **SMP Bruderan (`w851282136`, `[-253.3, -457.9]`, No. 63):** Yayasan Pius; sayap kolonial putih/krem & atap terakota. **UNKNOWN:** warna/layout detail, tinggi & signage eksak.
   - **SMAN 2 Purwokerto (`w189646092`, `[198.4, -426.5]`, No. 69, dekat way bernama `w189529344` `"SMA 2"`):** Cagar budaya kolonial 1 lantai memanjang, koridor lebar, atap genteng cokelat-merah, gerbang lengkung berpaduan *wuwungan* Jawa. **UNKNOWN:** warna gerbang & elevasi sayap belakang.
   - **SMAN 1 Purwokerto (`w189646767`, `[263.2, -333.2]`, No. 73):** Cagar budaya kolonial simetris, dinding putih, jendela tinggi, atap genteng terakota gelap. **UNKNOWN:** gerbang/signage eksak & denah sayap belakang.
   - *(GKJ Purwokerto berada di Jl. Bayangkara `w996760295`, bukan di Jl. Gatot Subroto.)*
   - Sumber: `kemendikdasmen.go.id`, `sman1purwokerto.sch.id`, `sman2-purwokerto.sch.id`, `bruderanpwt.sch.id`, OSM lokal.

---

## B. Purwokerto Selatan — Berkoh & Pengadilan Negeri Purwokerto

5. **Monumen Jenderal Gatot Soebroto (Berkoh, bundaran `w181772829` pusat `[3687.15, 1613.25]`)**
   - Radius dalam bundaran `19,43 m` (`trunk`, `Jl. Supardjo Rustam × Jl. Dr. Gumbreg × Jl. Panglima Besar Sudirman`), **183 m selatan `RSUD Prof. Dr. Margono Soekarjo`** (`w288741950`, `-7.436219, 109.267759`) dan bersebelahan dengan `Taman Kota Purwokerto` (`w288764599`). Diresmikan 24 Mei 1982: patung perunggu berkuda (~3–4 m, memegang tongkat komando) di atas pedestal silinder beton (~5 m) dan alas segi lima (*pentagonal*).
   - **Disambiguasi:** Bundaran barat **`w25376012`** (`[3078.8, 1457.5]`) berjarak ~630 m dari RSUD Margono (persimpangan Gerilya × Soedirman × HM Bahroen); sumber primer menyebut patung berkuda berada di depan/seberang RSUD Margono sehingga dipetakan ke `w181772829`.
   - **UNKNOWN:** Warna finis pedestal eksak, teks prasasti lengkap, dan konfirmasi visual akhir terhadap bundaran `w25376012` (Tugu Adipura).
   - Sumber: `wikipedia.org`, `panturatalk.com`, `disway.id`, OSM lokal.

6. **Pengadilan Negeri Purwokerto Kelas I B (`w850938460`, `[1146.2, 1749.8]`, Jl. Gerilya No. 241)**
   - Berada ~160 m timur `Taman Kota Andhang Pangrenan` (`w295950197`, `[985.3, 1762.1]`), sisi selatan `Jl. Gerilya` (`w193066613`). Teks papan resmi terverifikasi: **`PENGADILAN NEGERI PURWOKERTO KELAS I B`**.
   - **UNKNOWN (celah tagging OSM & bukti foto):** Tidak ada tag `amenity=courthouse` maupun `name` di OSM lokal; pemetaan ke tapak `w850938460` (`1.401 m²`) bersifat konservatif dibanding `w850938468` (`823 m²` sisi utara). Jumlah lantai pasti, bentuk/warna atap aktual 2026, tata ruang halaman/gerbang, serta posisi utara vs selatan jalan wajib diverifikasi foto/Street View.
   - Sumber: `pn-purwokerto.go.id`, `inaproc.id`, `banyumas24jam.com`, OSM lokal.
