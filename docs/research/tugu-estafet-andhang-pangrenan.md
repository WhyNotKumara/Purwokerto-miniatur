# Tugu Estafet dan Taman Kota Andhang Pangrenan

Sumber data primer koordinat: kompilasi lokal `public/data/districts/purwokerto-selatan.json` (data mentah `data/raw/` tidak diubah). Tidak ada foto yang dipakai sebagai tekstur maupun aset.

## 1. Tugu Estafet (`landmark-tugu-estafet`)

- **Lokasi OSM terverifikasi:** Tengah bundaran persimpangan **Jl. Gerilya × Jl. KH. Wachid Hasyim × Jl. Letjen S. Parman**, Karangklesem, Purwokerto Selatan (`w1146029532`, `w1146029533`, `w1146029543`, `w224707360`, `w1146029545`, `w1146029546`, `w1227374236`).
- **Geometri bundaran lokal:**
  - Titik pusat: `[1088.25, 1720.15]` (koordinat proyeksi dunia, meter).
  - Radius cincin centerline: min `26,94 m`, rata-rata `27,09 m`, maks `27,22 m`.
  - Lebar permukaan jalan (`trunk`): `17,2 m` (setengah lebar `8,6 m`).
  - Tepi dalam bersih jalur aspal bundaran: `~18,34 m` dari pusat.
- **Model 3D (`landmark-tugu-estafet`):**
  - Pulau bundaran berkerb batu radius `15,8 m` (menyisakan >`2,5 m` jarak bersih ke tepi aspal dalam).
  - Taman rumput, jalur paving radial silang, 6 tiang lampu taman, dan rumpun semak keliling.
  - Pedestal berundak oktagonal (`r = 4,9 m → 3,85 m → 2,8 m`) dengan plakat huruf timbul 3D `TUGU ESTAFET`.
  - Kolom tugu bergaya estafet/obor (`tugu-estafet-column`) dengan tiga sirip miring naik, cawan obor perunggu/emas, dan puncak api terstilasi.
- **Sumber riset (pencarian web 2022–2026):**
  - Monumen Estafet dibangun tahun 1980 (tinggi literatur ~5 m) melambangkan estafet semangat pembangunan antar-generasi di bundaran eks Terminal Lama Purwokerto / Andhang Pangrenan ([disway.id / Radar Banyumas](https://radarbanyumas.disway.id/) dan arsip lokal Banyumas via ringkasan pencarian web).
  - Taman bundaran dirawat berkala oleh DLH Kabupaten Banyumas.
- **UNKNOWN:** Warna cat pasti bodi tugu, bentuk detail relief/tangan/api asli, tinggi aktual hingga puncak api (skala diorama dipertegas sedikit agar terbaca dari jalur trunk), teks plakat resmi, serta tata letak lampu sorot malam asli.

## 2. Taman Kota Andhang Pangrenan (`landmark-andhang-pangrenan`, `w295950197`)

- **Poligon OSM terverifikasi:** `w295950197` (`park`, nama: `Taman Kota Andhang Pangrenan`), bbox `x = 966.9..1095.6`, `z = 1743.0..1915.2` (`128,7 × 172,2 m`).
- **Penyempurnaan batas aman jalan (0 m² tumpang tindih):**
  - Poligon mentah `w295950197` sedikit menjorok ke lebar permukaan aspal yang dirender untuk Jl. Gerilya (`w1153139423`, hingga `-4,55 m`), bundaran (`w1146029543`, `-2,62 m`), dan Jl. KH. Wahid Hasyim (`w189997587`, `-2,73 m`).
  - Jalan perumahan `w630130981` menembus sisi timur-selatan pada `z ≈ 1877` (`x = 1045..1096.8`); pagar timur sengaja diputus pada `z = 1872..1882` agar akses jalan tetap terbuka.
  - Seluruh segmen pagar (`ap-fence-*`), apron parkir, plaza, dan promenade berada di dalam poligon ter-inset aman dengan hasil **0,00 m²** tumpang tindih jalan (`auditPlacements`).
- **Bangunan OSM yang ada di dalam `w295950197` (11 unit dipertahankan utuh oleh `building-kit.js`):**
  - `w850938444` (`34×34 m`, pusat `1008.2, 1854.2`), `ov_dff2a72c1b` (`29,7×22,9 m`, `1047.1, 1769.6`), `w850938448` (`14,9×14,6 m`), `w850938446`, `w850938447`, `w850938445`, `w850938443`, `w850938442`, `w850938480`, `w850938481`, `ov_84886a6d3a`.
  - Elemen taman baru (parkir depan, plaza tengah, panggung, gazebo, pergola lampion, dan pepohonan) ditempatkan di ruang terbuka tanpa menimpa kesebelas bangunan tersebut.
- **Model komposit 1-persil (`landmark-andhang-pangrenan`):**
  - Pagar keliling tembok rendah krem + teralis besi + pilar (`andhang-pangrenan-fence`).
  - Gerbang utama monumental menghadap Jl. Gerilya (`andhang-pangrenan-main-gate`) dengan atap limasan/kap terakota, huruf timbul 3D dua sisi `TAMAN ANDHANG PANGRENAN`, dan pos loket/keamanan (`andhang-pangrenan-loket`).
  - Gerbang timur sekunder menghadap Jl. KH. Wahid Hasyim (`andhang-pangrenan-east-gate`, `TRAP TIMUR`).
  - Apron parkir depan beraspal dengan marka garis parkir (`andhang-pangrenan-parking-apron`, `ap-parking-bays-*`).
  - Plaza tengah melingkar + jalur pejalan kaki ber-paving (`andhang-pangrenan-central-plaza`, `andhang-pangrenan-east-promenade`, `ap-walk-*`).
  - Panggung hiburan terbuka (`andhang-pangrenan-stage`) dengan signage 3D `PANGGUNG HIBURAN`, 4 gazebo beratap tajug/joglo (`ap-gazebo-1..4`), bangku taman, tiang lampu, pergola lampion gantung (`ap-lampion-walkway`), dan 24 pohon peneduh tropis multi-lobus.
- **Sumber riset (2022–2026):**
  - [Taman Rekreasi Andhang Pangrenan — Pemkab Banyumas](https://www.banyumaskab.go.id/) (eks terminal bus ~4 ha, gerbang & pagar tembok-besi, patung Bawor, panggung hiburan, gazebo, lampion malam, area parkir luas).
  - [Wikipedia: Taman Andhang Pangrenan](https://id.wikipedia.org/wiki/Taman_Andhang_Pangrenan), [Travelspromo](https://travelspromo.com/), [Paradisotour](https://paradisotour.co.id/), dan [JogjaSuper](https://jogjasuper.co.id/) (huruf timbul gerbang utama, jam operasional & fasilitas umum).
- **UNKNOWN:** Geometri detail patung Bawor (tidak dikarang dalam bentuk patung kasar), warna cat pasti gerbang utama & pagar besi, posisi pasti gerbang sekunder timur/barat, fungsi spesifik tiap unit dari 11 poligon bangunan OSM di dalam taman, serta tata letak lampion dan pergola aktual.
