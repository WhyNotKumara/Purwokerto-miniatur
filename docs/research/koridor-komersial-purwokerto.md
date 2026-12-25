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
- **Status Mie Gacoan (`Jl. Dr. Soeparno No. 99`) & merek F&B/ritel modern lain (`Mixue`, `Starbucks`, `Solaria`, dll.)**: **`UNKNOWN`** pada tag `name` / `names.primary` poligon bangunan OSM maupun Overture Maps `2026-12-16.0` (0 kecocokan nama di dalam dataset mentah).
- **Disiplin `AGENTS.md` Pasal 2 & 5**: Tapak fisik bangunan ritel di sepanjang koridor `Jl. Dr. Soeparno` sudah tertutup oleh `+246` tapak nyata Overture Maps, namun **tidak ada gedung fiktif, gang karangan, maupun signage merek stiker/karangan** yang ditambahkan pada bangunan yang belum terverifikasi tag identitas maupun foto fasad terkininya (`UNKNOWN`).
