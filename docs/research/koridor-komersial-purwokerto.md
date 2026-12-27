# Audit Koridor Komersial Utama Purwokerto (OSM + Overture Maps)

- **Tanggal riset & audit**: 2026-12-25
- **Sumber geospasial**:
  - OpenStreetMap mentah (`data/raw/osm/*.raw.json`, ODbL) — jalan & rute murni OSM apa adanya.
  - Overture Maps Foundation rilis `2026-12-16.0` (`data/raw/overture/buildings-banyumas.raw.geojson`, Buildings theme ODbL; GERS/metadata CDLA-Permissive-2.0) — gabungan `OpenStreetMap`, `Google Open Buildings`, dan `Microsoft ML Buildings`.
- **Sumber alamat komersial eksternal**: GrabFood / Pikiran Rakyat (2025–2026) untuk verifikasi lokasi outlet Mie Gacoan Purwokerto (`Jl. Dr. Soeparno No. 99, Arcawinangun`, dekat GOR Satria).

## Ringkasan Cakupan Tapak Koridor Utama (55 m di sekitar simpul jalan OSM)

Sesudah penggabungan dan deduplikasi poligon Tahap 1 (`85.243 → 115.215` bangunan total 6 wilayah):

| Koridor Jalan Utama | Segmen Jalan OSM | Bangunan OSM | Tambahan Overture | Total Sesudah Dedup | Catatan |
| --- | ---: | ---: | ---: | ---: | --- |
| **Jl. Dr. Soeparno** (Arcawinangun / GOR Satria — lokasi **Mie Gacoan Purwokerto No. 99**) | 6 | 490 | **+246** | **736** | +50,2% tapak fisik baru dari Overture Maps. |
| **Jl. Jenderal Soedirman** (Alun-alun / Rita SuperMall) | 44 | 1.151 | **+480** | **1.631** | +41,7% tapak fisik baru; `Jl. Pereng` belakang Rita 100% terbuka. |
| **Jl. Prof. Dr. HR Bunyamin** (Unsoed / Grendeng) | 5 | 664 | **+161** | **825** | Kawasan pendidikan & kuliner utara. |
| **Jl. Gerilya** (Purwokerto Selatan) | 26 | 1.091 | **+276** | **1.367** | Koridor penghubung selatan & terminal. |
| **Jl. Bung Karno** (Menara Pandang Teratai) | 4 | 38 | **+81** | **119** | +213% tapak fisik baru di koridor arteri baru. |
| **Koridor Dukuhwaluh / Jl. KH. Ahmad Dahlan** (Kampus I UMP) | 0 bertag nama | 2.493 (desa) | **+872** (desa) | **3.365** (desa) | Nama ruas jalan belum ditag di ekstrak OSM mentah; bangunan sekitar UMP sudah ditutup penuh dari Overture. |

## Identitas Penyewa Komersial Terverifikasi vs `UNKNOWN`

- **18 bangunan komersial/hotel/ritel bertag nama** ditemukan di OSM gabungan: antara lain `Aston Imperium Hotel Purwokerto`, `Moro Purwokerto`, `COR Hotel Purwokerto`, `Dominic Hotel`, `D'Ben Hotel Purwokerto`, `Hotel Borobudur Purwokerto`, `Hotel Gunung Slamet`, `Hotel Roda Mas`, `Hotel Asri Baru`, `Hotel Legend`, serta beberapa gerai `Indomaret` / `Alfamart` dan `Karita`.
## Disiplin `AGENTS.md` Pasal 2 & 5

- **Status Mie Gacoan (`Jl. Dr. Soeparno No. 99`) & merek F&B/ritel modern lain (`Mixue`, `Starbucks`, `Solaria`, dll.)**: **`UNKNOWN`** pada tag `name` / `names.primary` poligon bangunan OSM maupun Overture Maps `2026-12-16.0` (0 kecocokan nama di dalam dataset mentah).
- **Disiplin `AGENTS.md` Pasal 2 & 5**: Tapak fisik bangunan ritel di sepanjang koridor `Jl. Dr. Soeparno` sudah tertutup oleh `+246` tapak nyata Overture Maps, namun **tidak ada gedung fiktif, gang karangan, maupun signage merek stiker/karangan** yang ditambahkan pada bangunan yang belum terverifikasi tag identitas maupun foto fasad terkininya (`UNKNOWN`).

## Pembaruan Part 5 (27 Desember 2026) — Perbaikan Jalan di Dekat Kantor BRI (`w188867662` Jalan RA. Wiriatmaja / Jalan Bank)

- **Akar masalah:** `w188867662` (`Jalan RA. Wiriatmaja`, `alt_name`/`old_name`: `"Jalan Bank"`, terletak di antara **BRI KC Purwokerto** `w189537446` dan **Museum Bank Rakyat Indonesia** `w189537142`, tercatat pada `purwokerto-barat.json`) bertag OSM `highway=unclassified, lanes=2, sidewalk=both, surface=asphalt, oneway=no`. Sebelumnya `classifyRoad()` memetakan `unclassified` menjadi `residential` (`4,5 m`) tanpa trotoar, tanpa marka tengah/tepi, tanpa PJU, dan tanpa lalu lintas.
- **Perbaikan (`src/core/road-profile.js`, `src/world/district-builder.js`, `src/world/pilot-streetscape.js`, `src/main.js`):**
  - Lebar jalur ditingkatkan menjadi **`8,0 m`** aspal gelap + trotoar dua sisi (total **`9,5 m`**, setengah lebar `4,75 m` bebas dari bangunan terdekat `ov_0832a2902a` `4,76 m`, BRI KC `23,64 m`, dan Museum BRI `25,16 m`).
  - Ditambahkan marka garis putus-putus tengah, garis tepi putih padat kedua sisi, PJU kedua sisi (`±4,4 m`), serta lalu lintas dua arah **lajur kiri** (angkot + mobil, terverifikasi dua arah pasca-evaluasi Dishub Banyumas `disway.id`).
- **`UNKNOWN`:** Lebar survei eksak (meter desimal), pola marka detil di lapangan, gaya/jarak eksak tiang PJU, dan konflik tag OSM `cycleway=lane` vs sumber teks *shared road* (jalur sepeda hijau **tidak** dicat tanpa bukti foto). Tidak ada nama jalan baru yang dikarang.
