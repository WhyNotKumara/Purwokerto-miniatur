# Riset Tier A — Gedung Rektorat Unsoed

Riset 25 Desember 2026. Tapak OSM lokal w190030574 bernama Rectorate Building of Jenderal Soedirman University, pusat XZ [1244, −2118]. Overture GERS 9f91bd1a-8faa-43a3-8259-b3fa0fe4ebf0 memuat tapak yang sama dengan sumber w190030574@6. Masterplan Unsoed mengonfirmasi tiga lantai dan fungsi administrasi. Tapak bernama menjadi satu-satunya massa rektorat di render.

Foto depan ANTARA TV Agustus 2026 menunjukkan fasad krem, jendela berulang dengan sirip, kanopi limasan gelap, dua pilar, dan huruf **REKTORAT** gelap di antara dua ornamen wajik. Model menempatkan fasad ini ke sisi koridor HR Bunyamin, mengikuti akses persil, dengan huruf dan ornamen sebagai volume terpisah. Dimensi detail diambil sebagai proporsi foto, tanpa klaim ukuran survei. Foto berita Detik Agustus 2026 menjadi pembanding sisi timur.

Lambang kelembagaan Unsoed terverifikasi dari identitas resmi, termasuk palet kuning #FFDF16. Foto 2026 menunjukkan lettering identitas universitas dan ornamen gunungan pada kompleks monumen di gerbang utama. Foto terbit Juni 2025 menunjukkan lambang resmi sebagai huruf O pada papan UNSOED di depan UPT Perpustakaan (OSM w190030581). Citra Esri membantu mencocokkan atap limasan gelap rektorat dan persil perpustakaan. Tanggal akuisisi citra dan titik persis dudukan papan di halaman perpustakaan belum terlihat jelas. Penempatan lambang pada fasad rektorat, titik presisi emblem di monumen, dan detail pada sisi yang tertutup pohon atau halaman dalam tetap **UNKNOWN**. Model rektorat mengikuti huruf yang terlihat pada fasad. Tautan Google Maps dan Street View tidak menyediakan semua sudut melalui alat riset.

- [OSM w190030574](https://www.openstreetmap.org/way/190030574)
- [Masterplan resmi Gedung Rektorat](https://masterplan.unsoed.ac.id/Detail/bangunan/231)
- [Tampak depan ANTARA TV, Agustus 2026](https://video.antaranews.com/preview/2026/08/full/SANS_REKTOR-TERKENA-OTT-PLH-REKTOR-UNSOED-TUNGGU-PUTUSAN-KEMDIKTISAINITEK.jpg)
- [Dokumentasi sisi timur, Agustus 2026](https://www.detik.com/jateng/berita/d-8633091/gedung-rektorat-unsoed-jadi-sasaran-vandalisme-cctv-diduga-dirusak)
- [Identitas dan SVG resmi Unsoed](https://unsoed.ac.id/en/tentang/identitas)
- [Foto resmi monumen dan lettering, 2026](https://unsoed.ac.id/berita/tembus-elite-nasional-unsoed-borong-pendanaan-p2mw-dan-pkm-2026)
- [Foto papan UNSOED di UPT Perpustakaan, terbit Juni 2025](https://www.pikiran-rakyat.com/pendidikan/pr-019409811/pendaftaran-jalur-mandiri-unsoed-2025-jadwal-syarat-dan-cara-daftar-lengkap)
- [Citra Esri World Imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer)

## Pembaruan Part 3 (27 Desember 2026 — Resolusi Dua Gerbang `#05` vs `#13` & Kampus Timur Karangwangkal)

Inspeksi ulang `bahan/kampus-ump-unsoed/unsoed-grendeng/00-readme.md` dan ke-13 foto primer membuktikan bahwa `#05` dan `#13` **BUKAN** versi lama/baru dari gerbang yang sama, melainkan **dua gerbang terpisah**:
1. **Gerbang Barat / Utama (`#05` Mei 2026, Jl. Prof. DR. HR Bunyamin, akses `w190030594`):** busur merah-putih besar dengan rusuk putih dalam sekunder, motif wajik emas pada kaki busur merah, puncak segitiga + medali emas Unsoed, huruf timbul emas **`UNIVERSITAS JENDERAL SOEDIRMAN`**, dan videotron LED berpedestal abu-abu di kiri gerbang (`unsoed-west-gate-videotron`).
2. **Gerbang Timur / Karangwangkal (`#13` Feb 2024, Jl. Dr. Soeparno, akses `w1251105140` mengarah lurus ke `ov_d307124c9b` `"MIPA FST Unsoed"`):** busur **abu-abu gelap** dengan motif oranye pada kaki busur, tulisan 3D **`UNIVERSITAS JENDERAL SOEDIRMAN`** + **`MERDEKA - MAJU - MENDUNIA`**, 2 totem direktori runcing berbingkai merah, **6 gunungan wayang emas** (3 kiri + 3 kanan), dan 3 palang parkir oranye-putih (`gerbang-lengkung-unsoed-karangwangkal`). Status pengecatan terbaru 2026 Gerbang Timur tetap **`UNKNOWN`**.

Pembaruan bangunan mengikuti poligon OSM asli (`extrudePolygonMesh`, nol AABB overhang) dan disimpan di `UNSOED_UPGRADED_IDS` (`building-kit.js` melewati ekstrusi generik tanpa mengurangi hitungan **92.062** bangunan aktif):
- **Graha Widyatama (`w190031944`, `#06`/`#07`):** ditambah kanopi horizontal merah, pos jaga beratap genteng terakota (`graha-widyatama-guardhouse`), dan pilar pagar *dusty-pink*.
- **Taman Patung Jenderal Soedirman (`#04`):** alas bertingkat heksagonal + teras bata merah rendah.
- **FISIP (`w219612464` depan 1 lantai oranye/terakota + `w219612474` belakang 5 lantai putih berlapis lis atap cokelat gelap, `#08`).**
- **Masjid Fatimatuzzahra (`w219612469`, `#02`/`#10`):** aula krem, kubah biru-pucat, dan menara utara putih ramping.
- **PKM (`w190159238`, `#10`):** paviliun limasan gelap rendah + dinding panjat tebing luar ruang (`pkm-rock-climbing-wall`).
- **Fakultas Peternakan (`w190159327`, `#11`)** & **Fakultas MIPA (`ov_d307124c9b`, `#12`)** mengikuti poligon asli.
- **Papan nama 3D terverifikasi tanpa mengarang fasad (`UNKNOWN`):** `FAKULTAS HUKUM` (`w196419613`), `FAKULTAS EKONOMI DAN BISNIS` (`w229842235`), `FAKULTAS PERTANIAN` (`w211827657`), dan `FKIK UNSOED` (`w190159204`).
- **UNKNOWN tambahan:** fasad detail per gedung FH/FEB/Faperta/Biologi/FPIK/FK/RSGMP/IAB, status cat 2026 Gerbang Timur `#13`, sisi belakang Rektorat (`w190030574`) & Graha Widyatama, serta 4 persilangan air tanpa tag jembatan. (FT Unsoed di Blater Purbalingga di luar cakupan v0.1.)

## Tahap 2 / Bagian 3 — Unsoed Grendeng dan HR Bunyamin

Inspeksi 26 Desember 2026. Foto primer adalah 13 berkas dan `00-readme.md` di `bahan/kampus-ump-unsoed/unsoed-grendeng/`. Foto digunakan untuk membandingkan bentuk dan lokasi. Citra satelit #01–#03 menunjukkan lintasan merah, kampus menyebar di sela permukiman dan sawah serta urutan Graha–FISIP–Rektorat menghadap HR Bunyamin. Street View #05 Mei 2026 menang atas warna abu-abu #13 Februari 2024. Foto #04 Januari 2024 memperlihatkan podium bertingkat dan gunungan di sisi patung; foto resmi Unsoed 2026 menguatkan keberadaan monumen. Foto #06–#08 Mei 2026 memperlihatkan limasan bertingkat gelap, gerbang Graha, halte dan pagar koridor. Foto #09 Maret 2024 menjadi referensi bentuk portal FIB, status ornamen persis pada 2026 belum diketahui. Foto #10–#12 Mei 2026 menunjukkan pagar merah-putih dan papan nama PKM, Peternakan, dan MIPA.

- Gerbang memanjang di atas akses terpetakan `w190030594`, terpisah dari arteri `w190403461`. Lengkung berlapis merah-putih dan huruf timbul emas mengikuti #05. Bentang dan offset adalah perkiraan visual terhadap persil dan akses. Medali emas dimodelkan pada puncak; pahatan kecil yang tidak terbaca belum diklaim sebagai replika lambang.
- Graha Widyatama memakai tapak tunggal `w190031944` dari atlas, volume utuh, dua tingkat limasan gelap, portiko, dinding nama dan halte di tepi HR Bunyamin. Bentuk atap diverifikasi dari #03, #06, #07. Posisi kecil papan, pagar dan halte mengikuti urutan foto, bukan ukuran survei. [BPU Unsoed, penggunaan dan dokumentasi Graha](https://bpu.unsoed.ac.id/unit-usaha/unsoed-asset-utilization).
- Lapangan `w190031312` tetap terbuka di depan kampus, dengan podium, siluet patung berkuda dan gunungan emas. Bentuk kecil patung disederhanakan. Lintasan stadion memakai dua bagian keliling `w191195967` dan `w1312239169` dan tetap terbuka di tengah. Kapasitas/program tidak dipakai untuk mengarang bentuk tribun. [Dokumentasi fasilitas olahraga resmi](https://bpu.unsoed.ac.id/unit-usaha/unsoed-sports) · [Tapak stadion di masterplan resmi](https://masterplan.unsoed.ac.id/Detail/bangunan/25).
- HR Bunyamin `w190403461`/`w961906233` dan Soeparno `w190002399` tetap utuh. Merah-putih ditambahkan pada segmen muka kampus di #05 dan #08–#12 dengan akses masuk terbuka. Kampus memakai tipologi gedung publik, ruko koridor dibedakan tanpa merek karangan, vegetasi di pekarangan dan pinggir jalan diperpadat dengan seed. Pagar lama dan belakang bangunan tanpa bukti tidak dirinci.
- Gedung lima lantai di FISIP dikonfirmasi oleh [peresmian UMCC 7 Maret 2025](https://map.fisip.unsoed.ac.id/berita/peresmian-gedung-unsoed-mandiri-creativepreneur-center-umcc-fasilitas-berkualitas-menuju-program-pasca-yang-unggul). ID persis volume baru belum dapat dipisahkan dari tapak gedung FISIP lama pada atlas lokal. Model mempertahankan inventaris yang ada dan belum mengganti satu tapak berdasarkan dugaan.
- **UNKNOWN**: detail belakang dan utilitas atap Graha/Rektorat yang tertutup, warna belakang gedung fakultas, kondisi detail portal FIB 2026, tinggi dan pahatan eksak patung, angka lajur dan rupa tribun sekarang, lampiran logo halte/crest kecil pada foto. Empat persilangan air tanpa tag jembatan tetap UNKNOWN. Tidak menambah gang yang tidak ada di OSM.

Data Utara: 20.077 bangunan (15.475 OSM + 4.602 tambahan Overture), 1.172 segmen jalan/gang, 29 fitur air, 19 jembatan OSM, dan empat penyeberangan air UNKNOWN. Graha diganti satu banding satu pada render tanpa memotong inventaris.

Bukti Mode Cerah: [Rektorat dan parkir](../screenshots/b3-pwt-utara-rektorat-unsoed.png), [gerbang grazing](../screenshots/b3-pwt-utara-gerbang-grazing.png), [atap Graha](../screenshots/b3-pwt-utara-graha-atap.png), [denah stadion](../screenshots/b3-pwt-utara-stadion-denah.png), dan [Soeparno](../screenshots/b3-pwt-utara-soeparno-fakultas.png). Gambar diperiksa untuk arah jalan, warna dan bentuk gerbang, atap bertingkat, lintasan yang terbuka, serta hubungan pagar dan bangunan terhadap jalan. Identifikasi detail kecil tetap mengacu pada foto primer.

## Pembaruan Kompleks 1-Persil (28 Desember 2026 — Pagar Keliling, Parkir, Pos Jaga & Stadion)

Menindaklanjuti audit foto primer `bahan/kampus-ump-unsoed/unsoed-grendeng/` (`#01`–`#13`, warna Gerbang Barat `#05` Mei 2026 diprioritaskan di atas `#13` Feb 2024):
- **Rektorat & Taman Patung Soedirman:** `unsoed-rektorat-fence` (pagar merah-putih berdasar beton krem dengan pilar) sepanjang HR Bunyamin & sisi selatan/timur (bukaan `w190030594` & `w190030882` tetap terbuka), `pos-jaga-gerbang-barat-unsoed`, pelataran parkir bergaris putih (`parkir-rektorat-unsoed`), serta jalur pejalan kaki `jalur-rektorat-taman-soedirman` / `jalur-rektorat-utara-plaza` (terpisah bersih melintasi `w190030594`).
- **Graha Widyatama (`#06`/`#07` Mei 2026):** `unsoed-graha-wall` (dinding batu gelap berpilar *dusty-pink* sepanjang HR Bunyamin, utara, dan timur — bebas dari `w926541917` & `w292266188`), daun gerbang geser besi `graha-widyatama-sliding-gate`, serta pelataran parkir `parkir-graha-widyatama`.
- **FISIP (`#08`):** `unsoed-fisip-fence` dengan bukaan akses `w926539596`/`w926539595`/`w1250439368` dan pelataran parkir dalam `parkir-fisip-unsoed`.
- **Masjid Fatimatuzzahra (`w219612469`):** pelataran paving `pelataran-masjid-fatimatuzzahra` dan pagar keliling putih-biru `pagar-masjid-fatimatuzzahra`.
- **Jl. Dr. Soeparno (PKM, Fapet, FMIPA, FIB; `#09`–`#12`):** `unsoed-soeparno-fence`, `pos-jaga-gerbang-timur-unsoed` di sisi Gerbang Timur Karangwangkal (`w1251105140`), serta apron parkir bermarka putih (`parkir-pkm-unsoed`, `parkir-fapet-unsoed`, `parkir-fmipa-unsoed`).
- **Stadion Gelora Soesilo Soedarman (`#01`):** marka lapangan sepak bola putih + dua gawang 3D (`stadion-soesilo-lapangan`) dan pagar keliling `pagar-stadion-soesilo` di luar cincin `w194859295`.
- **Verifikasi nol tumpang tindih jalan:** `0` benturan *at-grade* kotak berorientasi terhadap seluruh segmen jalan OSM aktif `purwokerto-utara.json`. Detail belakang pagar, pola parkir mikro di luar foto primer, dan kondisi cat 2026 Gerbang Timur tetap **`UNKNOWN`**.
