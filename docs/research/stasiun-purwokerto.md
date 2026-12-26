# Riset Tier A — Stasiun Purwokerto (PWT) & Gerbang Barat (Tugu Gada Rujak Polo)

- **Tanggal pembaruan riset**: `2026-12-26` (koreksi penuh orientasi timur–barat berdasarkan 7 foto referensi resmi `D:\PurwokertoMiniatur\bahan\stasiun-tugu\` April 2024–April 2026 + riset web 2022–2026 + audit OSM lokal)
- **Wilayah**: `Purwokerto Barat` (Kelurahan Kober & Bantarsoka — PT KAI Daop 5 Purwokerto)
- **Provenance**: `verified` (7 foto primer resmi Paduka Raja di `bahan/stasiun-tugu/` + atlas OSM lokal + publikasi resmi PT KAI/DJKA/media 2022–2026; seluruh rincian tanpa bukti foto eksplisit ditandai `UNKNOWN`)
- **Aturan penggunaan foto (`AGENTS.md` §2)**: Seluruh 7 foto di `D:\PurwokertoMiniatur\bahan\stasiun-tugu\` hanya dipakai sebagai **referensi mata** untuk membangun ulang massa, atap, fasad, pagar, dan signage 3D di kode; **dilarang** ditempel sebagai tekstur dan **dilarang** didistribusikan sebagai aset. Bila hasil web search bertentangan dengan foto `bahan/stasiun-tugu/`, **foto `bahan/stasiun-tugu/` menang**.
- **Dokumen terkait**: Audit penuh wilayah Bagian 2 di [purwokerto-barat.md](file:///D:/PurwokertoMiniatur/docs/research/purwokerto-barat.md); riset terowongan & portal Underpass dekat bundaran di [underpass-jenderal-soedirman.md](file:///D:/PurwokertoMiniatur/docs/research/underpass-jenderal-soedirman.md).

---

## 1. Koreksi Kritis Orientasi Timur–Barat (Revisi Total Catatan Lama 25 Des 2026)

Catatan versi `2026-12-25` sebelumnya **keliru menukar sisi timur dan sisi barat** (sempat menulis Jl. Kober/Jl. Pemuda di sisi barat dan Jl. Stasiun di sisi timur). Inspeksi langsung 7 foto resmi `bahan/stasiun-tugu/` dan proyeksi metrik OSM lokal (`-X` = barat, `+X` = timur, `-Z` = utara, `+Z` = selatan) memastikan orientasi nyata berikut:

1. **Sisi Timur (`+X`, `Jl. Pemuda` & `Jl. Kober`)**:
   - **`Jl. Pemuda`** berjalan utara–selatan di sisi timur langsung di luar pagar area parkir & fasad timur Stasiun Purwokerto (foto `#03`, `#05`).
   - **`Jl. Kober`** berjalan sejajar di sebelah timur `Jl. Pemuda` (pada elevasi sedikit lebih tinggi dengan pembatas jalur hijau bertalud batu kali), menjadi akses masuk utama **Gerbang Timur** (`22 Jl. Kober`, foto `#07`) dan lokasi tugu dinding **tulisan 3D `"KAI Purwokerto"`** (`18 Jl. Kober`, foto `#06`) serta **Hall Timur** (`w867542859`) & **Skybridge Utara** (`w874773228`).
2. **Sisi Selatan / Akses Keluar (`+Z`, `Jl. Stasiun`)**:
   - **`Jl. Stasiun`** (`w188868280`, `secondary`) membentang dari selatan (dekat Bundaran Tugu Gada Rujak Polo / Jl. Jend. Sudirman) ke utara–timur laut menuju simpang pertemuan `Jl. Pemuda` & `Jl. Setasiun I`, tepat menghadap **Gerbang `"PINTU KELUAR"`** di ujung selatan pelataran stasiun (`74 Jl. St.`, foto `#04`).
3. **Sisi Barat (`-X`, Jalur Rel Aktif, Peron, & `Pintu Barat`)**:
   - Koridor **rel kereta api aktif (jalur 1–5+)** dan **overcapping peron** berada di sebelah **barat** bangunan utama stasiun (`w190400100`, foto `#03`).
   - **`Pintu Barat`** (`w1573340770`) beserta **Grab Shelter Pintu Barat** (foto `#03`) dan **integrasi Bus Trans Banyumas (Maret 2026)** berada di sisi **barat daya** di seberang barat rel aktif (terhubung akses Jl. Saga Baru / Jl. Stasiun sisi barat dan jembatan penyeberangan selatan `w1573340772`).

---

## 2. Atlas OSM Lokal & Koordinat Metrik Eksak (`data/raw/osm/purwokerto-barat.raw.json` & `bespoke-shapes.json`)

| Elemen Stasiun & Sekitar | ID OSM | Koordinat Pusat / Rentang XZ (m) | Dimensi / Luas | Tag OSM Kunci & Fungsi |
| --- | --- | --- | --- | --- |
| **Node Stasiun Purwokerto** | `n12048382009` | `[-1391.0, -512.5]` | — | `railway=station`, `railway:ref=PWT`, `ele=75`, `addr:street=Jalan Pemuda` |
| **Bangunan Utama Stasiun Purwokerto** | `w190400100` | `[-1376.8, -547.4]` (`X:-1388.4..-1366.0`, `Z:-591.6..-503.1`) | `22,4 × 88,5 m` (`962 m²`) | `building=train_station`, `layer=1`, `operator=Kereta Api Indonesia` |
| **Overcapping Kanopi Peron Utama** | `w1573340746` | `X:-1413.6..-1354.8`, `Z:-593.2..-409.4` | `58,8 × 183,8 m` (bbox) | `building=roof`, `layer=1`; menaungi peron & rel utama di barat bangunan |
| **Sayap Utara Stasiun (Penyambung Skybridge)** | `w1573340747` | `X:-1395.5..-1372.1`, `Z:-634.3..-590.0` | `23,4 × 44,3 m` (bbox) | `building=yes`; sayap utara yang menerima ujung barat `Skybridge Utara` (`w874773228`) |
| **Hall Timur Stasiun Purwokerto** | `w867542859` | `[-1335.0, -610.3]` (`X:-1350.5..-1319.5`, `Z:-629.5..-591.2`) | `31,0 × 38,3 m` (`893 m²`) | `building=yes`, gedung loket/boarding modern sisi Jl. Kober (utara–timur) |
| **Skybridge Utara (Hall Timur ↔ Bangunan Utama)** | `w874773228` | `[-1365.6, -618.2]` (`X:-1382.0..-1349.3`, `Z:-623.3..-613.1`) | `32,7 × 10,2 m` (`193 m²`) | `building=yes`, `layer=1`; melintas di atas jalan dalam `w1573340749` (`tunnel=building_passage`) |
| **Jembatan Penyeberangan Selatan (Peron ↔ Pintu Barat)** | `w1573340772` | `X:-1416.6..-1388.4`, `Z:-407.9..-404.3` | `28,2 × 3,6 m` (footprint jalur) | `highway=footway`, `covered=yes`, `access=customers`; tampak jelas di foto satelit `#03` melintang timur–barat di atas rel selatan |
| **Pintu Barat Stasiun Purwokerto** | `w1573340770` | `[-1416.8, -376.0]` (`X:-1423.6..-1408.8`, `Z:-407.6..-349.7`) | `14,8 × 57,9 m` (`469 m²`) | `building=yes`; area akses barat daya, *drop zone*, Grab Shelter, & integrasi Trans Banyumas |
| **Masjid Al Ikhlas (Mushola kanan dalam Gerbang Timur)** | `w255666186` | `[-1346.1, -668.1]` (`X:-1357.9..-1335.5`, `Z:-678.0..-657.7`) | `22,4 × 20,3 m` | `amenity=place_of_worship`, tepat di utara jalan masuk Gerbang Timur (`w188867857`, `Z ≈ -651`) |
| **Pengatur Perjalanan KA (PPKA)** | `w190400098` | `[-1395.9, -653.7]` | `h = 4,1 m` | Bangunan operasional sisi utara stasiun |
| **Pusat Pengendali Operasi KA 5 (Pusdalopka)** | `w851094900` | `[-1401.4, -729.6]` | `h = 8,1 m` | Gedung operasi Daop 5 di utara emplasemen |
| **Depo Lokomotif & Kereta Purwokerto** | `w190193334`, `w874773218` | `[-1479.0, -762.0]` & `[-1489.7, -696.8]` | `h = 8,9 m` & `5,5 m` | `railway=depot` di sisi barat laut emplasemen |
| **Peron Aktif (OSM `railway=platform`)** | `w1313508874` (`1;2`), `w1313508875` (`3;4`), `w1313508876` (`4;5`), `w1573340766` (`1`), `w1573340767` (`2;3`) | Membentang utara–selatan sejajar rel barat bangunan | Diperpanjang hingga `300 m` (2024–2025) | `public_transport=platform`, `train=yes` |
| **Bundaran Tugu Gada Rujak Polo** | `w779485041` | `[-1214.5, -22.3]` (`X:-1231.5..-1197.5`, `Z:-39.2..-5.4`) | Ring jalan `34,0 × 33,8 m` (kolam `Ø ≈ 24 m`, tugu `h ≈ 13 m`) | Persimpangan Jl. Jend. Sudirman, Jl. Stasiun 2, & Jl. Bumiayu–Purwokerto |
| **Jembatan Kali Banjaran** | `w189171478` | `[-1176.2, -33.7] → [-1069.6, -17.1]` | Panjang way OSM `107,9 m`, `lanes=4` | DPU Banyumas `KB.33.002.343.05` (Ruas 343 Jl. Jend. Sudirman), langsung di timur bundaran Tugu |

### Catatan Audit Operasi & Penyaringan Rel Nonaktif
- Total rel aktif di `purwokerto-barat.json`: **`47` segmen** (`16` segmen `Jalur Kereta Api Cirebon–Kroya` + `31` segmen jalur emplasemen/siding aktif).
- Total rel nonaktif tersaring bersih oleh pipeline (`lifecycleFiltered.rails = 8`): **`7` segmen `Jalur Kereta Api Purwokerto–Wonosobo`** (`w196102007`, `w1396724149`, `w1396724150` [`bridge=yes`], `w1452035169`, `w1452035170` [`bridge=yes`] bertag `disused`; `w1091755695` bertag `abandoned`; `w1452035168` bertag `razed`) dan **`1` segmen `Jalur Trem Maos–Purwokerto Timur`** (`w1395930180`, bertag `abandoned`). **Nol (`0`) rel nonaktif** tersisa di data terkompilasi.
- **Catatan transparan 2 bangunan rumah sinyal berdiri**: `w1573256346` (`Rumah Sinyal B Purwokerto`, `[-1368.8, -250.7]`) dan `w1573256347` (`Rumah Sinyal A Purwokerto`, `[-1426.2, -667.6]`) bertag `building=yes` + `disused:railway=signal_box`. Keduanya adalah bangunan fisik yang masih berdiri (bukan `disused:building` / `demolished`), sehingga sah tetap masuk hitungan `18.806` bangunan tanpa menampilkan rel nonaktif.

---

## 3. Analisis Visual Detail 7 Foto Referensi Resmi (`D:\PurwokertoMiniatur\bahan\stasiun-tugu\`)

| No | Berkas Foto (`bahan/stasiun-tugu/`) | Sumber & Tanggal | Sudut / Sisi | Temuan Visual Terverifikasi (Acuan Wajib Kode) |
| --- | --- | --- | --- | --- |
| **#01** | `01-tugu-gada-rujak-polo-jl-raya-tegal.jpg` | Google Street View, **Apr 2026** | Dari Jl. Raya Tegal / Jl. Bumiayu–Purwokerto menghadap bundaran | **Tugu Gada Rujak Polo**: gada bertumpuk vertikal warna **emas matte/kuningan** melebar ke mahkota bulat berujung jarum tipis; berdiri di atas **alas drum hitam/abu tua** berhias **lis/cincin horizontal merah terang** di tengah & tepi bawah; dikelilingi melingkar **8 patung Kudi** khas Banyumas (**gagang tegak cokelat tua** di atas + **bilah melengkung perak/abu terang** mengapit drum); berdiri di **kolam air mancur bundar** berdinding batu abu-abu bertekstur vertikal dengan nosel pancuran tepi; dikelilingi **bak tanaman segitiga/menyudut** berlapis batu abu-abu berisi semak hijau & kemerahan di atas **apron beton abu-abu terang dua undakan**; perkerasan bundaran beton rigid, kanstin hitam-putih & *guardrail* logam di tebing barat; deretan ruko/warung 1–2 lantai beratap genteng cokelat-terakota kusam & dinding krem di sisi kanan. |
| **#02** | `02-satelit-tugu-gada-rujak-polo-bundaran.jpg` | Google Maps Satelit (Airbus/Maxar), **2026** | Tampak atas bundaran Tugu, Kali Banjaran, & rel barat | Bundaran Tugu Gada Rujak Polo berada di simpul **Jl. Jend. Sudirman**, **Jl. Stasiun 2**, dan **Jl. Bumiayu–Purwokerto** (berpulau pemisah segitiga hijau ke selatan menuju tikungan U Underpass Jenderal Soedirman). Tepat di **timur** membentang **Jembatan Kali Banjaran** 4 lajur melintasi alur **Kali Banjaran** yang lebar berbatu dan rimbun pepohonan tebing. Di **barat** melintang lurus **rel ganda aktif** utara–selatan; di utara jalan terdapat permukiman/warung beratap genteng cokelat-terakota rapat. |
| **#03** | `03-satelit-stasiun-purwokerto.jpg` | Google Maps Satelit, **2026** | Tampak atas penuh Stasiun Purwokerto (Utara di atas) | Memastikan orientasi penuh: bangunan stasiun & **overcapping peron panjang** membentang utara–selatan beratap **metal bergelombang abu-abu terang/perak dua jalur sejajar** (sisi timur berjajar panel surya gelap & deretan ventilasi/skylight bubungan; sisi barat overcapping peron tambahan abu-abu sedikit hangat). **Rel aktif & peron di BARAT** bangunan (rangkaian kereta terparkir di sepur utara); **`Jl. Pemuda` & `Jl. Kober` di TIMUR** dengan pelataran parkir aspal lebar & pepohonan rapat. Tampak **jembatan penyeberangan tertutup beratap abu-abu di selatan** melintasi rel menuju **`Pintu Barat Grab Shelter`** (`Gg. Bodas 2`) serta kompleks **Hall Timur & Skybridge utara** di dekat `TOMORO COFFEE`. |
| **#04** | `04-pintu-keluar-stasiun-jl-stasiun.jpg` | Google Street View, **Apr 2026** (`74 Jl. St.`) | Dari Jl. Stasiun (selatan) menghadap utara ke gerbang keluar | **Portal `PINTU KELUAR`**: balok kanopi datar abu-abu/krem-abu di atas dua pilar kotak kokoh (pos palang parkir kuning-hitam di kolong), bertuliskan huruf timbul 3D kapital **MERAH TEBAL `"PINTU KELUAR"`**. Di kiri (barat): dinding panjang berhias **mural hijau-toska motif dedaunan/ombak**, **pohon besar rindang**, deretan parkir motor, pembatas jalan plastik **oranye-krem**, serta bangunan sayap selatan/Kalog berdinding putih beratap **metal bergelombang abu-abu** (terlihat atap pelana putih/metal di belakang pohon). Di tengah simpang depan: **bundaran mini dari *water barrier* plastik oranye** berambu biru; di kanan: pulau pohon bertalud batu kali. |
| **#05** | `05-sisi-timur-stasiun-jl-pemuda.jpg` | Google Street View, **Apr 2026** (`36 Jl. Pemuda`) | Dari Jl. Pemuda menghadap utara menyusuri sisi timur stasiun | **Sisi timur stasiun**: bangunan rendah memanjang berdinding **putih** dengan **plinth batu kali gelap** (~1 m) di bagian bawah, bukaan jendela/ventilasi tinggi menjorok berbingkai gelap, deretan unit AC di bawah kanopi emperan datar abu-abu bertiang ramping, dan di atasnya membentang **atap metal bergelombang landai abu-abu terang** dengan deretan **panel surya gelap biru-hitam** (bukan genteng merah!). Pagar sepanjang Jl. Pemuda berupa **pilar beton putih bermahkota bola batu** + **pagar besi tempa abu-abu gelap/kehijauan**; di dalam pagar terdapat pelataran parkir aspal bergaris kuning, tiang lampu, dan **pohon tepi jalan rapat**; sisi timur Jl. Pemuda berupa talud batu kali berpepohonan rimbun memisahkan dari Jl. Kober. |
| **#06** | `06-tulisan-kai-purwokerto-jl-kober.jpg` | Google Street View, **Apr 2026** (`18 Jl. Kober`) | Dari Jl. Kober (timur) menghadap barat–barat laut | **Signage 3D `"KAI Purwokerto"`**: berdiri di atas **dinding penahan batu kali abu-cokelat** (±1,5 m) bertepi **kanstin hitam-kuning**; logo 3D tebal **`KAI`** (**`K` & `I` biru kobalt**, **`A` miring oranye terang** dengan aksen garis diagonal) disusul huruf timbul 3D kapital-kecil **`Purwokerto`** (**muka depan putih, tepi samping 3D biru kobalt**). Di belakangnya: sayap bangunan stasiun putih beratap **pelana (`gable`) gelap abu-arang berlis cokelat**, bangunan warisan putih beratap **limasan abu-arang** di kiri, dua **menara air tua KAI** putih beratap piramida kecil di kejauhan, dan sudut kanopi datar abu-abu Gerbang Timur di kanan. |
| **#07** | `07-gerbang-timur-stasiun-jl-kober.jpg` | Google Street View, **Apr 2024** (`22 Jl. Kober`) | Dari Jl. Kober (timur) menghadap barat tepat ke Gerbang Timur | **Gerbang Timur**: kanopi persegi panjang **datar lebar berlapis ACP abu-abu perak** di atas **dua pilar kotak masif** berlapis batu/granit abu-abu medium (wajah dalam pilar kanan beraksen kisi kayu/logam cokelat tua), pos & palang parkir di tengah. Di kanan (utara): **totem pilon vertikal biru dongker KAI** berkepala lengkung dengan logo `KAI`, kotak putih `P+R`, tulisan putih vertikal **`Stasiun Purwokerto`**, panah putih `←`, dan **garis miring oranye terang** di kaki. Pagar tepi berupa **pilar putih bertopi rata + kisi besi hijau tua berujung runcing** di atas kanstin hitam-kuning. Di dalam kanan (utara, lokasi `Masjid Al Ikhlas` `w255666186`): **mushola** berdinding krem & **atap genteng tanah liat merah bertingkat dua (`tajug/limasan`)**; di dalam kiri (selatan): bangunan putih beratap abu-arang berlis cokelat dengan kanopi lengkung putih & kisi lengkung biru-emas. |

---

## 4. Bukti Pelengkap Web Search 2022–2026 (Sudut di Luar 7 Foto `bahan/`)

1. **Skybridge Utara & Hall Timur / Zona 2 (`w874773228` & `w867542859`)**:
   - Diresmikan akhir **Desember 2023** (`36 m × 6 m` menurut rilis PT KAI; bbox OSM `32,7 × 10,2 m`), menghubungkan gedung loket / *customer service counter* modern di sisi **Jl. Kober** menuju ruang tunggu Zona 2 dan Bangunan Utama, dilengkapi lift, eskalator lantai 1–2, serta gerbang *face recognition boarding* (per 1 Mei 2024 boarding dipusatkan di **Pintu Area Skybridge** & **Pintu Barat**).
   - Fasad eksterior modern minimalis dominan **kaca transparan, rangka besi/baja gelap, serta atap/aksen putih–abu netral** (`kai.id`, `kompas.com`, `detik.com`, `beritasatu.com`, `infopurwokerto.com`, 2023–2025).
2. **Proyek Peninggian Peron & Overcapping Baru (2024–Desember 2025)**:
   - Peron jalur 1–5 ditinggikan dari `0,5 m` menjadi **`1,0 m`** dan diperpanjang hingga total **`300 m`** (+`50 m` ke selatan pada jalur 2–4), dilengkapi *guiding block* ramah disabilitas (`viva.co.id`, 2025).
   - Pemasangan struktur **overcapping rangka baja baru** sepanjang **`+100 m` ke selatan** dan **`+20 m` ke utara** (target rampung **Desember 2025**), konsisten dengan foto satelit `#03` (2026) yang memperlihatkan dua bentangan panjang atap metal abu-abu terang sejajar di atas rel (`viva.co.id`, `youtube.com`, 2025).
3. **Pintu Barat (`w1573340770`) & Integrasi Bus Trans Banyumas (Desember 2025–Maret 2026)**:
   - Sejak **Desember 2025** difungsikan penuh sebagai *drop zone* (`drop off`/`pick up`), ditunjang peningkatan kualitas jalan akses **Jl. Saga Baru** (Jan–Feb 2026) dan **Grab Shelter** (tampak labelnya di foto satelit `#03`) (`rri.co.id`, `mandarnews.com`, `suaramerdeka.com`, 2025–2026).
   - Akhir **Maret 2026**, **Bus Trans Banyumas** (**Koridor 1** Ajibarang–Pasar Pon–Stasiun Pintu Barat–SMAN 1 & **Koridor 3A/3B**) resmi masuk langsung ke area **Pintu Barat Stasiun Purwokerto** (`suarapurwokerto.com`, `indiebanyumas.com`, `antaranews.com`, `detik.com`, `krjogja.com`, 2026).
4. **Dimensi Tugu Gada Rujak Polo & Jembatan Kali Banjaran**:
   - **Tugu Gada Rujak Polo** (diresmikan 8 Okt 2020, dipelihara berkala 2022–2026): tinggi tugu utama **`~13 m`**, diameter kolam bundaran **`~24 m`**, dikelilingi air mancur & **`8` patung senjata Kudi** khas Banyumas (`suaramerdeka.com`, `banyumaskab.go.id`, `ayosemarang.com`, `youtube.com`, 2020–2026).
   - **Jembatan Kali Banjaran** (`w189171478`): tercatat pada inventaris DPU Kabupaten Banyumas dengan nomor aset **`KB.33.002.343.05`** (Ruas 343 Jl. Jend. Sudirman, `dpubanyumas.anindyakarya.co.id`, 2022–2026).

---

## 5. Daftar `UNKNOWN` Eksplisit (Dilarang Mengarang)

Seluruh bagian di bawah ini **tidak tampak pada 7 foto `bahan/stasiun-tugu/` maupun foto sumber web 2022–2026** sehingga wajib dibiarkan bersih/netral tanpa ornamen atau signage karangan:

1. **Overcapping 2025 (sisi bawah & rangka interior)**: profil penampang persis rangka baja bagian dalam (pelana vs lengkung vs datar), tinggi bersih (*clearance*) dalam meter, serta warna cat rangka baja interior → **`UNKNOWN`**.
2. **Pintu Barat (`w1573340770`), Grab Shelter, & Shelter Trans Banyumas Pintu Barat**: tampak fasad setinggi mata (warna cat dinding, bentuk kanopi persis, huruf/warna signage 3D, serta model halte Trans Banyumas Maret 2026) → **`UNKNOWN`** (bangun kanopi modern putih/abu bersih & shelter netral tanpa stiker merek datar atau teks fiktif).
3. **Jembatan Penyeberangan Selatan (`w1573340772`)**: tampak samping setinggi mata (apakah dinding berkaca penuh, kisi baja terbuka, atau panel tertutup, serta tangga/lift di kedua ujungnya) → **`UNKNOWN`** (hanya atap datar/landai abu-abu melintang rel yang terverifikasi dari satelit `#03`).
4. **Sisi belakang bangunan penunjang**: tampak belakang/barat **Depo Lokomotif & Kereta** (`w190193334`, `w874773218`), **Pusdalopka** (`w851094900`), **PPKA** (`w190400098`), gedung **Kalog Express** di selatan, dan detail tata letak MEP atap → **`UNKNOWN`**.
5. **Tugu Gada Rujak Polo & Jembatan Kali Banjaran**: sisi belakang/utara Tugu setinggi mata (diasumsikan simetris radial 8 Kudi mengikuti denah bundar `#02`, namun detail plakat prasasti peresmian → **`UNKNOWN`**); jumlah bentang, tinggi/warna pagar pembatas, bentuk pilar bawah, dan model lampu jalan eksak **Jembatan Kali Banjaran (`KB.33.002.343.05`)** → **`UNKNOWN`**.

---

## 6. Sumber Rujukan (Diakses `2026-12-26`)

- **Foto Primer Resmi Paduka Raja** (`D:\PurwokertoMiniatur\bahan\stasiun-tugu\`): `00-readme.md` dan 7 foto (`01`–`07`, Google Maps Satelit 2026 & Google Street View Apr 2026 / Apr 2024).
- **Atlas Geospasial Lokal**: `data/raw/osm/purwokerto-barat.raw.json`, `public/data/districts/purwokerto-barat.json`, `public/data/bespoke-shapes.json`, `public/data/world-index.json`.
- **Publikasi Resmi & Media 2022–2026**:
  - Operasi & DJKA: [Laporan Posko Angkutan Nataru 2025/2026 DJKA](https://djka.kemenhub.go.id/files/202602/Laporan%20Posko%20Angkutan%20Nataru%2020252026.pdf#page=41); [Dokumentasi Skybridge Holiday 2026](https://www.youtube.com/watch?v=ZTlDxHKNrQc); [RRI riwayat eks Stasiun Timur](https://rri.co.id/purwokerto/regional/2723614/mengenal-kembali-bangunan-heritage-purwokerto-lewat-pemodelan-3d).
  - Skybridge, Overcapping, Pintu Barat, & Trans Banyumas (2023–2026): `kai.id`, `kompas.com`, `kompas.id`, `detik.com`, `beritasatu.com`, `infopurwokerto.com`, `viva.co.id`, `rri.co.id`, `mandarnews.com`, `suaramerdeka.com`, `suarapurwokerto.com`, `indiebanyumas.com`, `antaranews.com`, `krjogja.com`, `banyumaskab.go.id`.
  - Tugu Gada Rujak Polo & Jembatan Kali Banjaran (2020–2026): `suaramerdeka.com`, `banyumaskab.go.id`, `ayosemarang.com`, `kompasiana.com`, DPU Kabupaten Banyumas (`dpubanyumas.anindyakarya.co.id`, nomor jembatan `KB.33.002.343.05`).
