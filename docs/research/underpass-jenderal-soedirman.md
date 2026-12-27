# Riset Landmark & Infrastruktur — Underpass Jenderal Soedirman Purwokerto

**Tinjauan foto Tahap 3 (26 Desember 2026).** Foto liputan sisi barat menunjukkan pendekat melengkung, dinding penahan beton dan rambu batas jalur. [Radar Banyumas, dokumentasi 27 Mei 2023 sisi barat](https://radarbanyumas.disway.id/fokus-utama/read/77936/soal-vandalisme-di-sisi-barat-underpass-soedirman-begini-kata-kasatpol-pp). [Dokumentasi sekitar underpass Agustus 2024](https://dokumentasiperjalananku.blogspot.com/2024/08/underpass-jendral-soedirman-dengan.html) memberi konteks dari tepi rel. [Dokumentasi aduan 18 Juni 2025](https://lapakaduan.banyumaskab.go.id/waow/index/id/9053619300420) mencatat kondisi trotoar dan dinding sebelum [pembersihan September 2025](https://radarbanyumas.disway.id/purwokerto/read/144324/wajah-kusam-underpass-soedirman-mulai-dipoles-dpu-dan-tni-gelar-aksi-bersih-bersih-respons-keluhan-warga). Foto dekat yang tegas untuk kedua portal setelah pembersihan belum ditemukan; warna, relief dan tanda yang tidak terlihat tetap **UNKNOWN**. Profil jalan yang sudah diverifikasi di Bagian 2 dipertahankan, dan tidak dibangun owner underpass kedua di Selatan.

- **Tanggal riset**: `2026-12-26`
- **Wilayah**: `Purwokerto Barat` (perbatasan Kelurahan **Pasirmuncang** & **Bantarsoka**, tepat di selatan–barat daya Bundaran **Tugu Gada Rujak Polo** / dekat **Pasar Pon**)
- **Provenance**: `verified` untuk geometri jalan/rel, dimensi struktur boks, portal pembatas `4,2 m`, keberadaan dinding penahan, relief Jenderal Soedirman, serta teks nama (OSM lokal + foto satelit `#02` `bahan/stasiun-tugu/` + publikasi PUPR/Dishub/DPU/media 2019–2026); seluruh warna cat eksak pasca pengecatan ulang September 2025, detail visual portal, ornamen relief, dan pagar yang tidak memiliki bukti foto langsung ditandai **`UNKNOWN`**.
- **Aturan disiplin (`AGENTS.md` §2)**: Dilarang mengarang warna mencolok, motif mural/batik tak terverifikasi, ataupun teks/plakat stiker datar pada bagian `UNKNOWN`.
- **Dokumen terkait**: [stasiun-purwokerto.md](file:///D:/PurwokertoMiniatur/docs/research/stasiun-purwokerto.md) (Tugu Gada Rujak Polo & Jembatan Kali Banjaran); [purwokerto-barat.md](file:///D:/PurwokertoMiniatur/docs/research/purwokerto-barat.md) (audit penuh Bagian 2).

---

## 1. Geometri & Koordinat Metrik Eksak (`data/raw/osm/purwokerto-barat.raw.json` & `purwokerto-barat.json`)

Underpass Jenderal Soedirman (populer disebut *Underpass Jensud*) dirancang berbentuk **tapal kuda / huruf U melingkar ke selatan** dari Bundaran Tugu Gada Rujak Polo agar jalan arteri `Jl. Jenderal Soedirman` melintas **di bawah** rel ganda aktif `Jalur Kereta Api Cirebon–Kroya` tanpa perlintasan sebidang.

| Komponen OSM | ID Way | Kelas / Tag OSM | Rentang XZ (m) | Panjang Way | Fungsi & Hubungan Spasial |
| --- | --- | --- | --- | ---: | --- |
| **Boks Terowongan Lajur Selatan** | `w749670387` | `highway=primary`, `oneway=yes`, `tunnel=yes`, `layer=-1` (`underground: true`) | `[-1307.8, 191.7] → [-1327.9, 189.6]` | `20,2 m` | Arah timur → barat di bawah rel aktif |
| **Boks Terowongan Lajur Utara** | `w749670388` | `highway=primary`, `oneway=yes`, `tunnel=yes`, `layer=-1` (`underground: true`) | `[-1328.3, 180.6] → [-1306.5, 183.5]` | `22,0 m` | Arah barat → timur di bawah rel aktif |
| **Pendekat Timur (Turun, E → W)** | `w749670389` | `highway=primary`, `oneway=yes` | `[-1198.0, -18.3] → [-1307.8, 191.7]` | `273,1 m` | Melingkar dari sisi selatan Bundaran Tugu Gada Rujak Polo turun menuju mulut timur boks |
| **Pendekat Timur (Naik, W → E)** | `w749670390` | `highway=primary`, `oneway=yes` | `[-1306.5, 183.5] → [-1231.0, -18.2]` | `259,0 m` | Keluar mulut timur naik melingkar kembali ke Bundaran Tugu |
| **Pendekat Barat (Turun, W → E)** | `w749670393` | `highway=primary`, `oneway=yes` | `[-1404.2, -44.2] → [-1328.3, 180.6]` | `268,9 m` | Dari Jl. Jend. Sudirman / selatan Pasar Pon melingkar ke selatan turun menuju mulut barat boks |
| **Pendekat Barat (Naik, E → W)** | `w749670395` | `highway=primary`, `oneway=yes` | `[-1327.9, 189.6] → [-1381.8, -29.4]` | `245,1 m` | Keluar mulut barat naik kembali ke Jl. Jend. Sudirman sisi barat |
| **Rel Aktif Jalur Barat (di atas boks)** | `w1218571677` | `railway=rail`, `usage=main`, `gauge=1067`, `sleeper:material=concrete`, `maxspeed=85` | Memotong boks di **`[-1322.1, 190.2]`** & **`[-1321.2, 181.5]`** | — | `Jalur Kereta Api Cirebon–Kroya` melintas di elevasi permukaan/jembatan rel di atas boks |
| **Rel Aktif Jalur Timur (di atas boks)** | `w1218571678` | `railway=rail`, `usage=main`, `gauge=1067`, `sleeper:material=concrete`, `maxspeed=85` | Memotong boks di **`[-1316.9, 190.7]`** & **`[-1315.7, 182.3]`** | — | `Jalur Kereta Api Cirebon–Kroya` (jalur ganda sejajar `w1218571677`) |

- **Pusat Boks Terowongan**: sekitar **`[-1317.5, 186.0]` m** (mulut timur `x ≈ -1307`, mulut barat `x ≈ -1328`; lebar gabungan dua jalur boks `z ≈ 180..192` + median/trotoar & dinding sayap).
- **Relasi ke foto resmi `bahan/stasiun-tugu/`**:
  - Foto `#02` (`02-satelit-tugu-gada-rujak-polo-bundaran.jpg`, Google Maps satelit 2026) menampilkan ujung utara pendekat timur (cabang selatan `Jl. Bumiayu–Purwokerto` berpulau pemisah segitiga hijau tepat di selatan Bundaran Tugu Gada Rujak Polo) serta sepasang rel aktif utara–selatan di tepi kiri foto; titik terowongan boks sendiri (`z ≈ +186`) berada tepat di selatan batas bingkai foto `#02` (±208 m di selatan pusat Tugu `z = -22,3`).

---

## 2. Fakta Teknis & Visual Terverifikasi (2019–2026)

| Aspek | Fakta Terverifikasi | Sumber & Tahun |
| --- | --- | --- |
| **Riwayat konstruksi & operasi** | Mulai dibangun **Februari 2018** (kolaborasi APBN / DJKA–PUPR untuk sisi barat & struktur boks + APBD Pemkab Banyumas untuk sisi timur), diuji coba & beroperasi sejak **14 Januari 2019**. Masih beroperasi aktif sebagai jalur arteri barat Purwokerto (termasuk dilewati rute Trans Banyumas Koridor 1 menuju Pasar Pon & Stasiun Pintu Barat pada 2026). | `detik.com`, `antaranews.com`, `tribunnews.com`, `republika.co.id` (2019–2026) |
| **Dimensi struktur boks beton** | Konstruksi **boks beton bertulang** (*reinforced concrete box culvert*) di bawah rel ganda; tinggi bersih desain struktur boks **`5,0–5,2 m`**, dengan ketebalan pelat beton atas **`1,0 m`** dan pelat beton bawah **`1,1 m`**. | `antaranews.com`, `detik.com` (2019–2024) |
| **Portal pembatas ketinggian (Timur & Barat)** | Terpasang **portal pembatas ketinggian kendaraan** di kedua sisi pendekatan (**sisi timur dan sisi barat**) dengan batas tinggi operasional **`4,2 m`** dan batas beban kendaraan maksimal **`8 ton`** untuk melindungi boks terowongan serta jalur kereta api di atasnya. | `detik.com`, `antaranews.com`, `tribunnews.com` (2019–2025) |
| **Dinding penahan tanah (*retaining wall*)** | Lereng galian pendekatan diperkuat struktur **dinding penahan tanah beton** menggunakan teknologi precast ***Multiblock Retaining Wall System*** dan dinding penahan beton bertulang. | `multibangunpatria.com`, `detik.com` (2019–2024) |
| **Ornamen relief & tulisan nama** | Dinding sisi kanan dan kiri underpass memuat **relief/ornamen Panglima Besar Jenderal Soedirman** beserta nuansa perjuangan, serta tulisan penanda nama **`"Underpass Jenderal Soedirman Purwokerto"`**. | `detik.com`, `tribunnews.com`, `inews.id`, `antaranews.com`, `disway.id` (2019–2025) |
| **Perawatan & pengecatan ulang terbaru (2025)** | Setelah sempat dikeluhkan kusam, cat tulisan memudar, dan dicoret vandalisme (*pilox*), **DPU Kabupaten Banyumas bersama Kodim 0701/Banyumas** melakukan pembersihan dan **pengecatan ulang dinding** pada **September 2025** (*Karya Bakti Teritorial Prima* HUT TNI ke-80) sehingga kembali bersih dan rapi. | `disway.id`, `serayunews.com` (Sep 2025) |
| **Trotoar, rambu, & penerangan** | Dilengkapi **trotoar/jalur pejalan kaki** di sisi pendekatan, rambu lalu lintas/cermin tikungan & marka jalan dari Dishub Banyumas, serta lampu penerangan jalan & terowongan untuk operasi siang–malam. | `banyumaskab.go.id`, `disway.id`, `viva.co.id`, `youtube.com` (2022–2026) |

---

## 3. Daftar `UNKNOWN` Eksplisit (Belum Ada Bukti Foto Langsung 2022–2026)

> **Catatan transparansi**: `bahan/stasiun-tugu/` belum memuat foto setinggi mata mulut timur/barat Underpass Jenderal Soedirman, dan hasil `search_web` hanya menyediakan teks rangkuman berita/video tanpa membuka foto resolusi penuh secara langsung. Oleh karena itu seluruh rincian visual spesifik berikut **berstatus `UNKNOWN` dan DILARANG dikarang**:

1. **Warna cat eksak dinding & portal pasca pengecatan ulang September 2025**: apakah abu-abu beton alami, putih keabuan, krem, atau aksen warna tertentu → **`UNKNOWN`** *(arahan aman pemodelan: gunakan beton arsitektural abu-abu netral bersih tanpa warna mencolok atau motif batik/mural karangan)*.
2. **Posisi, ukuran, tipografi, & warna persis tulisan `"Underpass Jenderal Soedirman Purwokerto"`**: apakah dipasang pada balok portal atas mulut timur/barat, di dinding sayap pendekatan, atau huruf timbul/cat, serta apakah muncul di kedua sisi atau satu sisi → **`UNKNOWN`**.
3. **Material, warna, jumlah panel, & komposisi eksak relief Panglima Besar Jenderal Soedirman**: apakah relief beton cetak monokrom, panel logam/perunggu, atau gambar terbingkai, serta koordinat tepatnya di sepanjang dinding pendekat → **`UNKNOWN`** *(arahan aman: cukup panel relung relief arsitektural beton netral yang halus bila diperlukan; dilarang menempel gambar/stiker potret datar)*.
4. **Warna & bentuk detail portal pembatas `4,2 m`**: apakah rangka baja strip kuning-hitam atau merah-putih, posisi jarak persis (meter) dari mulut boks timur & barat, serta desain rambu batas `4,2 m` / `8 ton` → **`UNKNOWN`** *(arahan aman: portal rangka baja sederhana setinggi bebas `4,2 m` yang bersih & proporsional)*.
5. **Detail pagar pengaman (*railing*), pembatas median tengah, profil trotoar, & jarak/warna lampu LED**: tinggi & warna pagar tepi atas dinding penahan, ada/tidaknya trotoar terpisah di dalam boks `20–22 m`, dan temperatur warna/jarak lampu terowongan → **`UNKNOWN`**.
6. **Sistem drainase & rumah pompa**: letak fisik bak tampung/pompa air di titik terendah underpass → **`UNKNOWN`**.

---

## 4. Arahan Pemodelan Aman 6 Skala Ruang untuk `@pb-landmarks` & `@pb-district`

1. **Potongan medan & elevasi (`terrain-engine.js` & `district-builder.js`)**: Gali cekungan medan secara mulus di koridor `x ≈ -1358..-1255, z ≈ 172..198` (di sekitar `w749670387`/`w749670388`) agar jalan pendekat `w749670389`/`w749670390`/`w749670393`/`w749670395` turun nyata di bawah permukaan tanah & rel ganda `w1218571677`/`w1218571678`, tanpa sepotong pun tanah atau jalan permukaan menutup mulut boks maupun dasar terowongan.
2. **Struktur boks & jembatan rel (`purwokerto-barat-landmarks.js`)**: Bentuk boks beton bertulang abu-abu netral (`clear height ~5,0 m`, pelat atas `~1,0 m`) menopang balast, bantalan beton, dan sepasang rel aktif di atasnya; beri dinding penahan beton bertingkat di kiri–kanan lereng galian, pagar pembatas atas yang bersih, marka jalan dua arah terpisah, serta lampu penerangan hangat di dalam boks & pendekat.
3. **Portal `4,2 m` & disiplin anti-karangan**: Pasang portal pembatas tinggi `4,2 m` bersih di kedua pendekatan timur dan barat. Untuk relief Jenderal Soedirman & papan nama, patuhi batas `UNKNOWN` di Bagian 3 (tidak mengarang warna cerah, mural tak terbukti, atau stiker PNG datar).

---

## 5. Sumber Rujukan (Diakses `2026-12-26`)

- **Atlas OSM Lokal**: `data/raw/osm/purwokerto-barat.raw.json` & `public/data/districts/purwokerto-barat.json` (`w749670387`, `w749670388`, `w749670389`, `w749670390`, `w749670393`, `w749670395`, `w1218571677`, `w1218571678`).
- **Foto Referensi Resmi**: `D:\PurwokertoMiniatur\bahan\stasiun-tugu\02-satelit-tugu-gada-rujak-polo-bundaran.jpg` (Google Maps Satelit 2026 — memperlihatkan simpang pendekat timur di selatan Bundaran Tugu & rel aktif sisi barat).
- **Publikasi & Media 2019–2026**: `antaranews.com` (dimensi boks 5,0–5,2 m, pelat 1,0 m / 1,1 m, relief), `detik.com` (portal 4,2 m, batas 8 ton, pembagian proyek Pemkab–KAI, relief Jenderal Soedirman), `tribunnews.com` (desain U-shape Pasirmuncang–Bantarsoka, relief), `multibangunpatria.com` (*Multiblock Retaining Wall System* Underpass Jenderal Sudirman Purwokerto), `disway.id` & `serayunews.com` (aksi pembersihan & pengecatan ulang September 2025 oleh DPU Banyumas & Kodim 0701/Banyumas, keberadaan tulisan *"Underpass Jenderal Soedirman Purwokerto"*), `banyumaskab.go.id` (rambu & fasilitas Dishub), `viva.co.id`, `inews.id`, `republika.co.id`, `youtube.com`.

---

## 6. Bukti Foto Tambahan & Implementasi (27 Desember 2026)

Bukti foto dikumpulkan 27 Desember 2026 dan dipakai sebagai referensi mata saja, tidak ditempel jadi tekstur:

1. **Portal**: struktur beton abu-abu gelap, tulisan oranye besar `UNDERPASS JENDERAL SOEDIRMAN PURWOKERTO` di fasad atas, tiga emblem resmi terpasang di bawah tulisan di atas mulut terowongan. Sumber foto DJKN Kemenkeu 2021 dan Telkom University Purwokerto Oktober 2025, deskripsi konsisten. Ini menutup UNKNOWN lama soal posisi, warna, dan teks persis tulisan portal.
2. **Dinding dalam dan dinding penahan**: panel hijau dengan pola pohon kehidupan merah dan emas, relief potret Jenderal Soedirman berulang warna emas di latar merah dan hijau, trim emas. Sumber sama. Ini menutup UNKNOWN lama soal warna dinding dan komposisi relief secara umum; detail ukiran persis tetap tidak dikarang.
3. **Portal pembatas tinggi**: kuning-hitam melintang jalan di pendekatan, rambu lingkaran `4,2 m`, lampu gantung di bawahnya. Batas berat `8 ton`. Sumber foto malam Telkom University Purwokerto 2025 dan dokumen pembukaan 2018. Ini menutup UNKNOWN lama soal warna dan bentuk portal pembatas.
4. **Jalan dan rel**: jalan melengkung turun masuk dan naik keluar, median kerb hitam-putih dengan planter kecil, trotoar paving, marka arah kuning di dalam, rel kereta melintas di atas portal dengan pagar logam, kereta KAI putih-oranye lewat di atasnya, Gunung Slamet terlihat di latar utara pada foto siang.
5. **Keadaan terkini**: September 2025 DPU Banyumas dan Kodim 0701 membersihkan dan mengecat ulang dinding yang kusam penuh vandalisme, tulisan nama terlihat pudar sebelum dibersihkan; Oktober 2025 sebulan sesudah dicat dinding kembali penuh coretan vandalisme. Keadaan 2026: struktur dan ornamen sama, dinding tidak bersih sempurna. Model miniatur menampilkan ornamen aslinya bersih terbaca dan tidak menggambar vandalisme; vandalisme dicatat di sini sebagai catatan keadaan, bukan detail model.
6. **Sejarah**: dibangun Februari-Desember 2018 Pemkab Banyumas dan PT KAI, resmi dipakai 14 Januari 2019, 230 meter selatan perlintasan sebidang Jl. Jenderal Soedirman, bundaran barat dan timur diameter 30 m, Tugu Gada Rujak Polo di bundaran diresmikan 8 Oktober 2020.

Implementasi 27 Desember 2026 di `src/world/landmarks/purwokerto-barat-landmarks.js`: portal beton abu-abu gelap dengan tulisan oranye 3D `UNDERPASS JENDERAL SOEDIRMAN PURWOKERTO` dan tiga emblem di bawahnya di kedua mulut; dinding penahan hijau dengan panel trim emas bergantian pohon kehidupan merah-emas dan relief potret emas di latar merah, geometri prosedural; portal pembatas kuning-hitam di kedua pendekatan dengan rambu lingkaran `4.2M` dan lampu gantung; median kerb hitam-putih dengan planter; marka chevron kuning di lajur; profil turunan, boks, pagar rel, trotoar, dan lampu yang sudah ada dipertahankan. Bukti screenshot Mode Cerah: `docs/screenshots/underpass-portal-timur.png`, `underpass-portal-barat.png`, `underpass-dinding-ornamen.png`, `underpass-jauh-tugu-gada.png`.

UNKNOWN tersisa: detail ukiran persis relief dan emblem resmi, posisi persis rambu batas berat `8 ton`, penyeberangan Gang Rambutan tanpa tag jembatan, sistem drainase dan rumah pompa, serta keadaan vandalisme terkini sesudah Oktober 2025.
