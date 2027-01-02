# Dossier percobaan Pendopo Si Panji

Lingkup satu pendopo beserta kuncungan yang menempel. Pringgitan, Dalem Ageng, Kantor Bupati, akses, pagar, dan bangunan sekitar adalah konteks. Acuan kondisi sekarang adalah rekaman Street View April 2026 pada 03:21–03:55 di `bahan/Screen Recording 2026-12-29 212058.mp4`. Detail video kompleks tercatat di [dossier sebelumnya](dossier-kantor-bupati-pendopo-si-panji.md).

| Sisi atau unsur | Klaim | Status | Sumber |
| --- | --- | --- | --- |
| Tapak | Model menempel ke bagian selatan poligon gabungan `w190870205`. Batas persegi poligon 31,5 × 86,4 m dan area atlas 1.574 m². Angka ini untuk seluruh fitur OSM. | VERIFIED | `public/data/bespoke-shapes.json`, selisih X/Z maksimum dan minimum |
| Penempatan | Jangkar yang diwarisi untuk Pendopo adalah X=-474,6, Z=-101. | VERIFIED | Blok Pendopo lama di `src/world/landmarks/alun-alun-landmarks.js` |
| Ukuran | Lebar, kedalaman, tinggi tepi atap, dan tinggi bubungan Pendopo sebenarnya belum terukur dari video. | UNKNOWN | `kantor-bupati-depan-01.jpg` 03:42.5 dan poligon gabungan |
| Selatan | Serambi terbuka dan berbayang di bawah tepi atap terlihat melalui gerbang. | OBSERVED | `kantor-bupati-depan-01.jpg` 03:42.5 dan `kantor-bupati-depan-02.jpg` 03:40.5 |
| Selatan | Warna atap cokelat kemerahan dengan bidang bawah yang lebar. | OBSERVED | `kantor-bupati-depan-01.jpg` 03:42.5 |
| Timur | Kuncungan menghadap timur menurut survei historis. | VERIFIED | [Tesis Budi Tjahjono, hlm. PDF 61–62](https://files.core.ac.uk/download/151236231.pdf#page=61), dan [denah hlm. PDF 168](https://files.core.ac.uk/download/151236231.pdf#page=168) |
| Timur | Rincian kuncungan dan seluruh sisi timur kondisi 2026 belum terlihat langsung. | UNKNOWN | `kantor-bupati-kanan-01.jpg` 03:51.5 menyorot sayap lain |
| Barat | Pepohonan dan pagar menutup pandangan lengkap ke Pendopo. | UNKNOWN | `kantor-bupati-kiri-01.jpg` 03:21.5 |
| Utara | Bidang belakang dan sambungan aktual ke Pringgitan belum terlihat. | UNKNOWN | Rentang video 03:21–03:55, rekaman dari jalan selatan |
| Struktur | Pendopo memakai 36 tiang dalam susunan Joglo dan atap Tajug/Masjidan Lawakan dengan tekukan. | VERIFIED | [Abstrak tesis UNDIP](https://eprints.undip.ac.id/59746/1/TESIS_BUDI_TJAHJONO_K_%28201020113410011%29.pdf#page=5) dan [liputan RRI November 2025](https://rri.co.id/en/art-and-culture/1998182/privacy.html) |
| Atap | Posisi garis tekuk, kemiringan, dan keadaan atap dari atas pada 2026 belum terukur. | UNKNOWN | `kantor-bupati-depan-01.jpg` 03:42.5, tanpa pandangan udara |
| Benda di serambi | Benda bundar di kanan terlihat, tetapi jenisnya tidak dapat dipastikan dari frame ini. | UNKNOWN | `kantor-bupati-depan-01.jpg` 03:42.5 |

## Dimensi kerja model

Jangkar, tinggi lantai, dan tinggi kelompok tiang diwarisi dari model sebelumnya. Bentang eave dan kuncungan dipilih untuk muat di bagian selatan poligon, dengan proporsi atap disederhanakan. Puncak model memakai batas atas tingkat tengah dari model lama. Seluruh angka konstruksi tersebut berstatus INFERRED dan tidak dibaca sebagai dimensi as-built. Foto 06 dan frame gerbang merekam panorama yang sama.

## Bukti tambahan

Masih diperlukan foto lurus sisi barat dan utara dari halaman, foto dekat kuncungan dari timur, tampak atas/serong yang menunjukkan batas atap utama dan sambungan ke Pringgitan, serta dokumen ukur atau skala rujukan untuk tinggi dan bentang.

## Verifikasi percobaan

- Modul `src/world/landmarks/pendopo-si-panji.js` dipasang satu kali lewat pemilik kompleks. Pemeriksaan lokal menghitung 36 tiang dan 2.142 vertex di dalam poligon sumber, dengan normal permukaan atas atap mengarah ke atas. Sampel footprint tidak beririsan dengan bangunan sekitar yang diperiksa.
- Frame selatan 03:42.5 dipakai untuk membandingkan atap lebar dan serambi terbuka. Pada render pertama tepi atap kurang terlihat sebagai bidang gelap. Satu koreksi menambahkan tepi tersebut. Massa prosedural di sebelah depan menutup sebagian pandangan serambi dari selatan pada render konteks.
- Gambar model utara, timur, barat, dan atas diperiksa sebagai geometri. Sisi tertutup tetap UNKNOWN sebagai kondisi aktual. Render akhir tersimpan di `docs/screenshots/pendopo-si-panji-review/`.
