# Riset & Audit Bagian 2 — Kecamatan Purwokerto Barat

## Verifikasi visual lima bukti Mode Cerah

Referensi primer: `bahan/stasiun-tugu/00-readme.md` dan seluruh tujuh foto. Inspeksi dilakukan 26 Desember 2026.

| Screenshot | Foto rujukan | Yang dapat dicek |
| --- | --- | --- |
| [Stasiun oblique](../screenshots/b2-pwt-barat-stasiun-oblique.png) | #03, #05 | Overcapping memanjang di atas rel, sisi Pemuda putih/abu, deret panel surya, parkir dan jalur di timur. |
| [Gerbang Kober](../screenshots/b2-pwt-barat-stasiun-kober-gerbang.png) | #06, #07 | Kanopi datar dan totem di akses timur, volume skybridge, huruf timbul putih/biru pada penahan batu. Detail akhir cat dan gerbang berdasarkan foto 2024 tetap terbuka. |
| [Belakang dan atap](../screenshots/b2-pwt-barat-stasiun-rear-roof.png) | #03, #04, #05 | Arah overcapping, peron dan rel, jembatan pejalan kaki selatan, panel surya; tulisan pintu keluar dan mural tidak dapat dibaca dari sudut ini. |
| [Bundaran dan Banjaran](../screenshots/b2-pwt-barat-tugu-gada-banjaran.png) | #01, #02 | Pulau bundar berkolam, gada keemasan di tengah alas, hubungan dengan pendekat jalan dan dek Kali Banjaran. Bentang/pilar riil di bawah dek masih UNKNOWN. |
| [Underpass](../screenshots/b2-pwt-barat-tugu-underpass.png) | #02 untuk hubungan jaringan; OSM lokal untuk kedua boks | Dua pendekat turun di bawah rel aktif dan menyambung kembali ke jalan. Foto primer tidak menunjukkan kedua portal dari dekat, sehingga bentuk ornamen dan warna pascapengecatan tetap UNKNOWN. |

Tes situs `tests/purwokerto-barat.test.mjs` mengunci bukaan medan kedua lajur, profil dua ramp, tinggi kendaraan terhadap aspal, serta ruang bebas di bawah dek yang menopang rel. Lihat juga [audit peletakan lima wilayah](audit-peletakan-v01.md) untuk luas irisan yang tersisa, termasuk Pasar Pon.

- **Tanggal riset & audit**: `2026-12-26`
- **Cakupan**: **Bagian 2 dari 5 wilayah v0.1** — **Kecamatan Purwokerto Barat** (`7` kelurahan definitif: `Bantarsoka`, `Karanglewas Lor`, `Kedungwuluh`, `Kober`, `Pasir Kidul`, `Pasirmuncang`, `Rejasari`; dalam poligon HDX/BPS terdapat `8` fitur termasuk `1` poligon `Sawah` `id3302720555`), dengan fokus utama **Stasiun Purwokerto (beroperasi saja)**, **Tugu Gada Rujak Polo**, **Jembatan Kali Banjaran**, **Underpass Jenderal Soedirman**, rel aktif Cirebon–Kroya, serta koridor niaga & permukiman Purwokerto Barat.
- **Sumber referensi foto primer resmi (`D:\PurwokertoMiniatur\bahan\stasiun-tugu\`)**: `00-readme.md` + **`7` foto resmi** Paduka Raja (Google Maps Satelit 2026 & Google Street View April 2026, kecuali `#07` Gerbang Timur April 2024). Foto hanya sebagai **acuan mata** untuk membangun ulang geometri & signage 3D di kode; **dilarang** ditempel sebagai tekstur dan **dilarang** didistribusikan sebagai aset. Bila hasil web search bertentangan dengan `bahan/stasiun-tugu/`, **foto `bahan/stasiun-tugu/` menang**.
- **Pengecualian merek dagang (`AGENTS.md` §5)**: Merek dagang **Gacoan** dan **Dikichi** dikecualikan sepenuhnya (`0` kecocokan di data OSM/Overture Purwokerto Barat; **dilarang** dibuat signage-nya).
- **Dokumen terkait**:
  - Tier A Stasiun Purwokerto, Tugu Gada Rujak Polo, & Jembatan Kali Banjaran: [stasiun-purwokerto.md](file:///D:/PurwokertoMiniatur/docs/research/stasiun-purwokerto.md)
  - Underpass Jenderal Soedirman: [underpass-jenderal-soedirman.md](file:///D:/PurwokertoMiniatur/docs/research/underpass-jenderal-soedirman.md)
  - Sungai & Jembatan lintas kota: [sungai-dan-jembatan.md](file:///D:/PurwokertoMiniatur/docs/research/sungai-dan-jembatan.md)

---

## 1. Profil Wilayah & Audit Data Geospasial Eksak

- **Batas administratif**: HDX/BPS/Kemendagri `id3302720_purwokerto_barat.geojson` (CC BY-IGO), `8` fitur poligon (`Bantarsoka`, `Karanglewas Lor`, `Kedungwuluh`, `Kober`, `Pasir Kidul`, `Pasirmuncang`, `Rejasari`, plus poligon `Sawah` `id3302720555`).
- **Luas**: **`8,04 km²`** | **Centroid XZ**: **`[-2223.5, -295.0]` m** | **Elevasi Copernicus DEM**: **`64,0–94,6 m`** (rata-rata `78,3 m`), dengan latar utara **Gunung Slamet** (`[-2149.7, -20194.2]`, `3.428 m`) tetap aktif sejak v0.1.
- **Ukuran payload**: **`3.882,2 KB`** (`public/data/districts/purwokerto-barat.json`).
- **Kepemilikan modul (`scripts/who-owns.mjs`)**:
  - Wilayah distrik, jalan, rel aktif, sungai, pepohonan: `src/world/district-builder.js`, `src/world/building-kit.js`, `src/world/terrain-engine.js`, `src/world/pilot-streetscape.js`.
  - Tier A Stasiun Purwokerto (`w190400100`, `w867542859`, `w874773228`, `w1573340770`), Tugu Gada Rujak Polo (`w779485041`), Jembatan Kali Banjaran (`w189171478`), dan Underpass Jenderal Soedirman (`w749670387`/`w749670388`): dipindahkan bersih dari `alun-alun-landmarks.js` ke modul khusus `src/world/landmarks/purwokerto-barat-landmarks.js` (nol duplikasi owner).

### 1.1 Bangunan (`18.806` — Wajib Dipertahankan, Tidak Boleh Berkurang)

| Metrik Bangunan Purwokerto Barat | Jumlah Eksak | Persentase / Rincian |
| --- | ---: | --- |
| **Total bangunan terkompilasi** | **18.806** | `2.339,1 bgn/km²` |
| — Asal **OSM** | **13.794** | `73,35%` |
| — Overture Maps **diperkaya (*enriched*)** ke OSM | **1** | Atribut diperkaya dari Overture `2026-12-16.0` |
| — Overture Maps **ditambahkan (*gap-fill* sesudah dedup)** | **5.012** | `26,65%` |
| — Overture ditolak saat dedup/kompilasi | `221` | `bespoke=4`, `roadRailWater=216`, `selfDup=1`, `sliverOrSmall=0`, `lifecycle=0` |
| **Kelas (`b.k`)**: `residential` | **18.789** | `99,91%` *(gap tagging OSM: mayoritas ruko & bangunan publik hanya `building=yes`)* |
| **Kelas (`b.k`)**: `civic` | **9** | `0,05%` |
| **Kelas (`b.k`)**: `commercial` | **8** | `0,04%` |
| **Kelas (`b.k`)**: `industrial` / `dormitory` | **0** / **0** | `0,00%` |
| **Atap (`b.rf`)**: `hip` (limasan) | **15.181** | `80,72%` |
| **Atap (`b.rf`)**: `flat` (datar) | **3.625** | `19,28%` |
| **Atap (`b.rf`)**: `gable` (pelana) | **0** | `0,00%` *(perlu variasi pelana/limasan/datar secara deterministik di `building-kit.js`)* |
| **Warna Overture eksplisit (`rc`/`fc`)** | **0** | Seluruh warna dinding & atap prosedural dibangkitkan dari palet kode |
| **Sumber tinggi (`b.hs`)** | `18.806` | `osm:height=0`, `osm:levels=8`, `overture=0`, `estimated=18.798` (`99,96%`) |
| **Rentang & distribusi tinggi (`b.h`)** | `3,0–16,3 m` | Rata-rata `4,65 m` (maks `Pasar Manis` `16,3 m` & `Pasar Pon` `16,2 m`). `<4m: 5.566`; `4–6m: 11.148`; `6–10m: 2.083`; `10–15m: 7`; `≥15m: 2` |
| **Cek merek dikecualikan (`Gacoan`, `Dikichi`)** | **0** | `0` kecocokan baik di `purwokerto-barat.json` maupun `purwokerto-barat.raw.json` |

### 1.2 Jalan & Gang (`1.172` Segmen) + Audit Gap OSM

- **Total segmen jalan & gang terkompilasi**: **`1.172`** (`62` nama jalan unik; **`32`** segmen bertag nama `Gang` pada `25` nama gang unik, a.l. `Gang Riswan` 3 seg, `Gang Sutoyo` 2, `Gang Seruni` 2, `Gang Rasam` 2, `Gang Melati` 2, `Gang Kenanga` 2, `Jalan Pahlawan Gang V`, `Gang Bakung`, `Gang Teratai`, `Gang Delima`, `Gang Manggis`, `Gang Cempaka`, `Gang Duku`, `Gang Nangka`, `Gang Maya`, `Gang Menur`, `Gang Sukun`, `Gang Kantil`, `Gang Semangka`, `Gang Radiul`, `Gang Anggrek`, `Gang Dahlia`, `Gang Sawo`, `Gang Belimbing`, `Gang Rambutan`).

| Kelas Kompilasi (`r.c`) | Lebar Default (`r.w`) | Jumlah Segmen | Rincian Tag `highway=*` OSM Mentah |
| --- | ---: | ---: | --- |
| `trunk` | `14,0 m` | **20** | `trunk=20` (`Jl. Yos Sudarso`, `Jl. Patimura`, `Jl. Raya Cilongok`) |
| `primary` | `11,5 m` | **25** | `primary=24`, `primary_link=1` (`Jl. Jenderal Sudirman`, `Jl. Panglima Besar Sudirman`, Bundaran & Underpass) |
| `secondary` | `8,5 m` | **13** | `secondary=13` (`Jl. Stasiun`, `Jl. Pemuda`, `Jl. Mayjen Sutoyo`, `Jl. Bung Karno`, `Jl. Gatot Subroto`) |
| `tertiary` | `6,5 m` | **13** | `tertiary=13` (`Jl. Kober`, `Jl. KH Ahmad Zein`, dll.) |
| `residential` | `4,5 m` | **963** | `residential=824`, `living_street=138`, `unclassified=1` |
| `service` | `3,0 m` | **121** | `service=121` |
| `path` | `2,0 m` | **17** | `footway=11`, `path=3`, `steps=3` |
| **Total** | — | **1.172** | Seluruh `1.172` segmen jalan & gang dalam batas Purwokerto Barat tampil di semua tingkat zoom |

- **Segmen bertanda `underground: true` (`3` segmen)**:
  1. `w749670387` (`primary`, `[-1307.8, 191.7] → [-1327.9, 189.6]`, `tunnel=yes, layer=-1`) — boks selatan **Underpass Jenderal Soedirman**.
  2. `w749670388` (`primary`, `[-1328.3, 180.6] → [-1306.5, 183.5]`, `tunnel=yes, layer=-1`) — boks utara **Underpass Jenderal Soedirman**.
  3. `w1573340749` (`service`, `Jalan Stasiun`, `[-1367.2, -621.9] → [-1366.5, -612.4]`, `tunnel=building_passage`) — jalur kendaraan dalam stasiun di bawah **Skybridge Utara (`w874773228`)**.
- **Pelaporan jujur gap data OSM (`AGENTS.md` §4.5)**:
  1. Gang sempit permukiman yang belum terdigitasi di ekstrak OSM mentah (`data/raw/osm/purwokerto-barat.raw.json`) — misalnya `Gg. Bodas 2` yang terlihat labelnya di foto satelit `#03` maupun gang-gang kecil di Bantarsoka/Kober/Pasirmuncang — **dilarang dikarang**; dilaporkan jujur sebagai kekurangan data OSM.
  2. Ekstrak OSM lokal hanya memuat **`1` `node`** (`n12048382009` Stasiun Purwokerto `PWT`) dan **`28.638` `way`**, sehingga **`0` halte Trans Banyumas (`highway=bus_stop`)** terekam di data OSM lokal.
  3. Pada poligon jalan di luar batas kecamatan dalam kotak unduhan mentah, terdapat `8` way bertag `highway=corridor` (koridor dalam gedung) yang tidak termasuk jaringan jalan luar; tidak ada jalan kendaraan/gang valid yang dipotong.

### 1.3 Rel Aktif (`47`), Penyaringan Lifecycle (`8` Rel Nonaktif), & Konfirmasi Nol Kebocoran

- **Rel aktif terkompilasi (`rails = 47`)**: `16` segmen **`Jalur Kereta Api Cirebon–Kroya`** (jalur utama ganda berkecepatan `70–85 km/jam`, lebar sepur `1067 mm`, bantalan beton, tidak berlistrik) + `31` segmen jalur emplasemen/siding aktif di Stasiun & Depo Purwokerto.
- **Penyaringan data lama (`lifecycleFiltered` pada `world-index.json`)**:
  - **Rel nonaktif tersaring (`8` segmen — 100% dibuang sebelum kompilasi)**:
    - **`7` segmen `Jalur Kereta Api Purwokerto–Wonosobo`**: `w196102007` (`disused`), `w1091755695` (`abandoned`), `w1396724149` (`disused`), `w1396724150` (`disused` + `bridge=yes`), `w1452035168` (`razed`), `w1452035169` (`disused`), dan `w1452035170` (`disused` + `bridge=yes`);
    - **`1` segmen `Jalur Trem Maos–Purwokerto Timur`**: `w1395930180` (`abandoned:railway=tram`).
  - **Bangunan nonaktif (`lifecycleFiltered.buildings = 0`, `overture = 0`)**: **Nol (`0`)** bangunan bertag `disused:building`, `abandoned:building`, `demolished`, `razed`, atau `construction` lolos ke `purwokerto-barat.json`.
    - *Catatan audit transparan*: Dua rumah sinyal fisik yang masih berdiri (`w1573256346` **Rumah Sinyal B Purwokerto** `[-1368.8, -250.7]` dan `w1573256347` **Rumah Sinyal A Purwokerto** `[-1426.2, -667.6]`) bertag `building=yes` + `disused:railway=signal_box` (fungsi persinyalan lama nonaktif, namun bangunan fisiknya masih berdiri). Keduanya sah dipertahankan dalam `18.806` bangunan tanpa menyertakan rel nonaktif.
  - **Jalan nonaktif (`lifecycleFiltered.roads = 0`)**: **Nol (`0`)** jalan `disused`/`abandoned`/`demolished`/`razed`/`construction` lolos ke `purwokerto-barat.json`.
  - **Stasiun nonaktif (`lifecycleFiltered.stations = 0`)**: Hanya stasiun aktif `n12048382009` (`Purwokerto` / `PWT`) yang tampil.

### 1.4 Sungai (`24`), Jembatan OSM (`51`), & `1` `unknownWaterCrossings` (`UNKNOWN`)

- **Sungai & saluran air (`waterways = 24`)**:
  - `10` **`river`** (lebar `10 m`): `w189808494` **Kali Banjaran**, `w190012957` & `w190012960` **Kali Logawa** (perbatasan barat), `w194063072` **Kali Kranji** (perbatasan timur), serta `6` segmen sungai tanpa nama (`w191542276`, `w1311078927`, `w1348861888`–`w1348861891`).
  - `4` **`stream`** (lebar `3,5 m`): `w190866519` **Kranji** + `3` tanpa nama (`w211849129`, `w1442632228`, `w1573347369`).
  - `5` **`canal`** (lebar `6,0 m`): `w722436552`, `w741798437`, `w1201628432`, `w1201628434`, `w1201628436`.
  - `3` **`drain`** (lebar `3,5 m`): `w722436568`, `w722436578`, `w722436580`.
  - `2` **`ditch`** (lebar `3,5 m`): `w294442464`, `w722436567`.
- **Jembatan penyeberangan air terverifikasi OSM (`waterBridges = 51` di `world-index.json` `spine.bridges`)**: terdiri atas **`49` jembatan jalan** + **`2` jembatan rel aktif** (`w1573347374` & `w1573347376`, `Jalur Kereta Api Cirebon–Kroya` melintasi `w1573347369`):
  - **Atas `w189808494` (Kali Banjaran — `4` jembatan)**: `w189171478` **Jl. Panglima Besar Sudirman** (`primary`, DPU `KB.33.002.343.05`, `107,9 m`), `w190006884` **Jl. Pemuda** (`secondary`), `w190866516` & `w728927079` (`residential`).
  - **Atas `w1311078927` (`4` jembatan)**: `w189173406` & `w189173407` **Jl. Yos Sudarso** (`trunk`), `w728326557`, `w780808359` (`residential`).
  - **Atas `w191542276` (`1`) & `w190012960` Kali Logawa (`1`)**: `w189183743` **Jl. Raya Cilongok** (`trunk`) & `w189183870` (`trunk`).
  - **Atas `w194063072` & `w190866519` Kali Kranji (`6` jembatan)**: `w190866518` **Jl. Mayjen Sutoyo** (`secondary`), `w997599878` **Jl. Bung Karno** (`secondary`), plus `4` jembatan `residential`/`service`/`path`.
  - **Atas `w1442632228` (`1`)**: `w1249450688` **Jl. Patimura** (`trunk`).
  - **Atas `w1573347369` (`5` jembatan)**: `w1573347371` **Jl. Jenderal Sudirman** (`primary`), `2` jembatan rel aktif **Cirebon–Kroya** (`w1573347374`, `w1573347376`), `w1293438498` & `w1573347372` (`residential`).
  - **Atas saluran & kanal lain (`29` jembatan)**: `12` di `w722436552` (termasuk `w666818245` Jl. KH Ahmad Zein & `w189184043`), `5` di `w294442464` (termasuk `w294442461` **Jl. Kober** & `w722436563` Gang Riswan), `5` di `w1201628436`, `2` di `w722436568`, dan masing-masing `1` di `w211849129`, `w722436578`, `w722436567`, `w741798437`, `w1348861890` (`Sukajati`).
  - *(Catatan: terdapat `10` segmen jalan lain bertag `bridge=yes` di `purwokerto-barat.json` — a.l. `w188869091` Jl. Kober — yang tidak memotong way waterway pada ekstrak OSM lokal sehingga tidak masuk `51` `waterBridges`.)*
- **`unknownWaterCrossings = 1` (WAJIB DIPERTAHANKAN `UNKNOWN`, DILARANG MENGARANG JEMBATAN)**:
  - **ID Way Jalan**: **`w1579750824`** — **`Gang Rambutan`** (`highway=residential`, `layer=-1`, `surface=paved`, `maxspeed=30`, lebar `4,5 m`, rentang `[-1074.5, -1392.9] → [-1065.5, -1537.2]`, `lat -7.4115026..-7.4101984, lon 109.2247022..109.2247915`, kawasan utara Kelurahan Kober).
  - **Saluran yang Dipotong**: **`w294442464`** (`waterway=ditch` tanpa nama, lebar `3,5 m`) tepat pada koordinat metrik **`[-1075.3, -1425.3]`**.
  - **Alasan `UNKNOWN`**: Way `w1579750824` tidak memiliki tag `bridge=yes` maupun `tunnel=yes` di OSM mentah (hanya `layer=-1`). Sesuai `AGENTS.md` §2 & §4.5, **jangan mengarang jembatan** pada titik ini; biarkan tercatat sebagai `unknownWaterCrossings` (`UNKNOWN`).

### 1.5 LandPolys (`28`) & NamedPoints (`1`)
- **`landPolys = 28`**: `green=12`, `park=7`, `forest=5`, `commercial=2`, `residential=1`, `agricultural=1`.
- **`namedPoints = 1`**: `n12048382009` (`Purwokerto`, `kind=station`, `[-1391.0, -512.5]`, `provenance=verified`).

---

## 2. Koridor Komersial, Pasar, & Fasilitas Utama Purwokerto Barat

### 2.1 Koridor Jalan & Cakupan Bangunan (Radius 55 m dari Simpul Jalan OSM)

| Koridor Purwokerto Barat | Segmen OSM | Bangunan OSM | Tambahan Overture | Total Tapak | Karakter Kawasan & Catatan Riset 2022–2026 |
| --- | ---: | ---: | ---: | ---: | --- |
| **Jl. Jenderal Sudirman Barat / Jl. Panglima Besar Sudirman** | 13 | 233 | +126 | **359** | Arteri niaga utama barat kota: Museum BRI, BRI, Hotel Borobudur, Dinkes, Jembatan Kali Banjaran, Bundaran Tugu Gada Rujak Polo, Underpass Jenderal Soedirman, hingga simpang Pasar Pon / Bantarsoka. |
| **Jl. Yos Sudarso** (`trunk`) | 7 | 337 | +64 | **401** | Koridor arteri barat–selatan (Pasirmuncang–Rejasari–Karanglewas Lor): ruko, SPBU, akses RS Hermina & Astra Motor Purwokerto (`w809433390`, `13,8 m`). |
| **Jl. KH Ahmad Zein** (`tertiary`) | 2 | 330 | +54 | **384** | Koridor permukiman padat & ruko lokal wilayah barat. |
| **Jl. Kober** (`tertiary`) | 4 | 275 | +86 | **361** | Akses Gerbang Timur & papan 3D `KAI Purwokerto` (foto `#06`, `#07`), ruko jasa, kuliner, hingga Pasar Kober (`w1008872001`). |
| **Jl. Mayor Jenderal Sutoyo** (`secondary`) | 5 | 201 | +84 | **285** | Koridor komersial–perbankan & penghubung timur Purwokerto Barat menuju Pasar Manis / Kedungwuluh. |
| **Jl. Pemuda** (`secondary`) | 3 | 99 | +79 | **178** | Tepi timur Stasiun Purwokerto (foto `#05`), pagar besi & pepohonan rapat, menyeberangi Kali Banjaran (`w190006884`). |
| **Kawasan Pasar Pon (Jl. Pasar Pon Utara/Selatan)** | 2 | 136 | +20 | **156** | **Pasar Pon** (`w211929641`, `16,2 m`, Bantarsoka): direvitalisasi 2021–2022 berkonsep pasar rakyat modern bersih (zona kering/basah seperti Pasar Manis); 2026 aktif menjadi ruang ekonomi kreatif & titik transit Trans Banyumas. |
| **Jl. Patimura** (`trunk`) | 3 | 83 | +47 | **130** | Koridor arteri keluar barat menuju Karanglewas / Cilongok (pertokoan, fasilitas umum, melintasi `w1442632228`). |
| **Jl. Stasiun** (`secondary` & `service`) | 8 | 87 | +22 | **109** | Koridor penghubung Bundaran Tugu / Jl. Jend. Sudirman ke utara menuju gerbang `"PINTU KELUAR"` Stasiun Purwokerto (foto `#04`). |
| **Jl. Jenderal Gatot Subroto (barat)** (`secondary`) | 2 | 37 | +20 | **57** | Akses kawasan **Pasar Manis** (`w190204214`, `16,3 m`, pasar modern SNI bersih dengan sirkulasi terbuka) & perbankan. |

### 2.2 Daftar Bangunan Bernama Terverifikasi OSM (`30` Bangunan di `purwokerto-barat.json`)
- **Transportasi & Perkeretaapian**: `Depo Lokomotif dan Kereta Purwokerto` (`w190193334`), `Depo Lokomotif Purwokerto` (`w874773218`), `Pusat Pengendali Operasi Kereta Api 5 Purwokerto` (`w851094900`), `Pengatur Perjalanan Kereta Api Purwokerto` (`w190400098`), `Rumah Sinyal A Purwokerto` (`w1573256347`), `Rumah Sinyal B Purwokerto` (`w1573256346`).
- **Pasar, Ritel, Bank, & Hotel**: `Pasar Manis` (`w190204214`, `16,3 m`), `Pasar Pon` (`w211929641`, `16,2 m`), `Pasar Kober` (`w1008872001`, `4,0 m`), `Museum Bank Rakyat Indonesia` (`w189537142`, revitalisasi besar sejak Des 2023 memadukan replika fasad kolonial & gedung modern 5 lantai), `BRI` (`w189537446`), `Bank BTPN` (`w211570898`), `Bank Sinarmas` (`w211570903`), `Astra Motor Purwokerto` (`w809433390`, `13,8 m`), `Makmur Bahagia` (`w855613381`), `Hotel Borobudur Purwokerto` (`w211428998`), `Koperasi NUMas` (`w874117359`), `Indomaret` (`w304170366`), `Rumah Makan Padang` (`w304170368`), `Sablon Kaos Purwokerto (Dunia Studio)` (`w1080511489`), `Jersey Olahraga Purwokerto` (`w1080511491`).
- **Kesehatan, Pemerintahan, Pendidikan, & Ibadah**: `Rumah Sakit Islam Purwokerto` (`w851001048`, Jl. H. Mashuri No. 39, tipe C bernuansa cerah), `Dinas Kesehatan Banyumas` (`w850957742`), `SD Negeri 2 Kober` (`w1196297838`, `14,9 m`), `TK Pertiwi` (`w874113430`), `gedung sekolah` (`w259336852`), `Masjid Al-Muhajirin` (`w1330558395`, `12,1 m`), `Mushola Darul Hikmah` (`w570835238`, `9,5 m`), `Masjid Al Ikhlas` (`w255666186`, mushola kanan dalam Gerbang Timur Stasiun — terverifikasi foto `#07`), plus 1 tag informal OSM `#activistcfos` (`w874779915`).

### 2.3 Jaringan Bus Trans Banyumas (Update Maret 2026)
- **Koridor 1** (`Terminal Ajibarang – Cilongok – Karanglewas – RS Hermina – Underpass/Pasar Pon – Stasiun Purwokerto Pintu Barat – SMAN 1 Purwokerto`) dan **Koridor 3A/3B** resmi terintegrasi masuk langsung ke area **Pintu Barat Stasiun Purwokerto** sejak **akhir Maret 2026** (`suarapurwokerto.com`, `indiebanyumas.com`, `antaranews.com`, `detik.com`, 2026).

---

## 3. Daftar `UNKNOWN` Eksplisit (Bagian 2 — Purwokerto Barat)

1. **Penyeberangan air tanpa tag jembatan (`1` titik)**: `w1579750824` (`Gang Rambutan`) × `w294442464` di `[-1075.3, -1425.3]` → **`UNKNOWN`** (dilarang mengarang jembatan).
2. **Stasiun Purwokerto, Tugu, & Jembatan Kali Banjaran**: rincian sisi bawah/rangka interior overcapping 2025, tampak fasad & signage setinggi mata **Pintu Barat (`w1573340770`)**, tampak samping **jembatan penyeberangan selatan (`w1573340772`)**, tampak belakang Depo Lokomotif & Kalog, serta profil pagar/pilar/bentang eksak **Jembatan Kali Banjaran (`KB.33.002.343.05`)** → **`UNKNOWN`** (rincian lengkap di [stasiun-purwokerto.md](file:///D:/PurwokertoMiniatur/docs/research/stasiun-purwokerto.md)).
3. **Underpass Jenderal Soedirman**: warna cat dinding & portal eksak pasca pengecatan ulang Sep 2025, posisi/tipografi/warna tulisan `"Underpass Jenderal Soedirman Purwokerto"`, material/warna eksak relief Jenderal Soedirman, warna portal `4,2 m`, pagar atas, & jarak lampu → **`UNKNOWN`** (rincian lengkap di [underpass-jenderal-soedirman.md](file:///D:/PurwokertoMiniatur/docs/research/underpass-jenderal-soedirman.md)).
4. **Landmark sekunder & koridor niaga Purwokerto Barat**:
   - **Pasar Pon (`w211929641`)**, **Pasar Manis (`w190204214`)**, **Pasar Kober (`w1008872001`)**, **Museum BRI (`w189537142`, progres fisik 2025–2026 pasca groundbreaking revitalisasi 5 lantai Des 2023)**, **RSI Purwokerto (`w851001048`)**, **RS Hermina Purwokerto**, serta **Kantor Kecamatan Purwokerto Barat (Rejasari)**: warna cat eksak 2026, bentuk atap rinci, tampak belakang, dan teks signage 3D persis → **`UNKNOWN`**.
   - Identitas penyewa & signage spesifik tiap ruko sepanjang `Jl. Jend. Sudirman Barat`, `Jl. Yos Sudarso`, `Jl. Patimura`, `Jl. Pemuda`, `Jl. Kober`, `Jl. Stasiun`, dan `Bantarsoka` (di luar tag OSM & foto `#01`–`#07`) → **`UNKNOWN`** (gunakan diferensiasi tipologi ruko prosedural tanpa merek karangan & tanpa signage **Gacoan/Dikichi**).
5. **Halte Trans Banyumas & gang sempit di luar OSM**: `0` node `bus_stop` di ekstrak OSM lokal sehingga koordinat persis XZ serta tipe fisik tiap halte (shelter vs rambu TPB) di Pasar Pon, Underpass, RS Hermina, Jl. Sudirman Barat, dan Pintu Barat → **`UNKNOWN`**; gang sempit permukiman di luar `1.172` segmen OSM → **`UNKNOWN`** / gap data OSM (dilarang mengarang gang baru).
6. **49 jembatan air lain di luar Jembatan Kali Banjaran (`w189171478`) & kedalaman/material tebing 24 sungai/saluran**: → **`UNKNOWN`** (gunakan profil saluran terpotong di bawah grade Copernicus + jembatan OSM prosedural berdek, pagar, dan tiang).

---

## 4. Ringkasan 6 Skala Ruang untuk Implementasi Bagian 2

1. **Objek**: `18.806` bangunan utuh (nol pengurangan) dengan variasi atap **pelana, limasan, dan datar** berpalet warna beragam (bukan merah seragam), dinding bervariasi, jendela/pintu 3D menonjol/menjorok, pembedaan ruko koridor komersial vs permukiman; plus Tier A khusus **Stasiun Purwokerto** (mengikuti 7 foto `#03`–`#07`, atap metal abu + panel surya, overcapping panjang, skybridge utara + jembatan selatan, 3D `"KAI Purwokerto"`, Gerbang Timur ACP + totem biru KAI + mushola atap genteng merah, `"PINTU KELUAR"` merah + mural hijau), **Tugu Gada Rujak Polo** (emas + drum hitam-merah + 8 Kudi + kolam batu abu + pot semak), **Jembatan Kali Banjaran**, dan **Underpass Jenderal Soedirman**.
2. **Persil**: Pelataran parkir aspal timur stasiun berpagar pilar putih + besi, gerbang timur & keluar + pos palang, apron & drop-off Pintu Barat, pulau pemisah bundaran Tugu, serta setback persil ruko koridor barat.
3. **Lingkungan**: Nol tanah krem kosong — lahan parkir aspal/paving, balast emplasemen rel, pekarangan/rumput/sawah sisi barat (`Pasir Kidul`/`Karanglewas Lor`/`Sawah`), zebra cross & stop line di simpang utama (Tugu/Sudirman, Pemuda/Kober, Pasar Pon/Yos Sudarso), serta pepohonan rapat multi-tajuk (non-permen karet) yang steril dari rel aktif, kolam bundaran Tugu, dan galian Underpass.
4. **Kompleks**: Keterpaduan penuh kompleks **Stasiun Purwokerto** (Hall Timur ↔ Skybridge Utara ↔ Bangunan Utama & Overcapping ↔ Jembatan Selatan ↔ Pintu Barat) serta simpul **Bundaran Tugu Gada Rujak Polo ↔ Jembatan Kali Banjaran ↔ Underpass Jenderal Soedirman**.
5. **Koridor & Jaringan**: Seluruh **`1.172` segmen jalan & gang** OSM tampil di semua zoom (kecuali 3 segmen `underground` yang turun nyata ke terowongan/kolong), **`47` rel aktif** tajam berbalast-bantalan (`0` rel nonaktif), **`24` sungai** terpotong di bawah elevasi tanah, **`51` jembatan OSM** ber-dek/pagar/tiang, serta **`1` `unknownWaterCrossings` (`w1579750824`)** tetap utuh `UNKNOWN`.
6. **Distrik**: Elevasi Copernicus DEM (`64,0–94,6 m`), **Gunung Slamet** penanda utara, **Baturraden** tetap nonaktif sementara, mode default `ilustrasi` ringan untuk ASUS Vivobook Go 14 RAM 8 GB, deterministik penuh (nol `Math.random`, nol kunci shader patch baru).
