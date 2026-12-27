# Audit peletakan v0.1

Tanggal 26 Desember 2026. Satuan m². Masukan adalah tapak OSM dan Overture terkompilasi serta tapak landmark terpisah dari `bespoke-shapes.json`. Status awal diukur pada tree pekerjaan Neon sebelum perubahan render. Jalankan `node scripts/audit-placement.mjs --baseline --details` untuk profil lama dan `node scripts/audit-placement.mjs --details` untuk profil baru. Keluaran JSON berisi setiap tapak termasuk nilai nol, tiga jenis koridor, status elevasi, serta ID dan luas masing-masing irisan. Tanpa `--details` hasil diringkas per wilayah.

| Wilayah | Bangunan terkompilasi (tetap) | Tapak diaudit | Jalan sebelum → sesudah | Sungai sebelum → sesudah | Rel sebelum → sesudah |
| --- | ---: | ---: | ---: | ---: | ---: |
| Purwokerto Timur | 19.662 | 19.663 | 26.704,635 → 25.176,645 | 1.115,973 → 1.115,973 | 0 → 0 |
| Purwokerto Barat | 18.806 | 18.810 | 24.780,447 → 23.373,485 | 1.065,388 → 1.065,388 | 195,314 → 195,314 |
| Purwokerto Utara | 20.077 | 20.078 | 25.955,939 → 24.354,549 | 1.290,264 → 1.290,264 | 0 → 0 |
| Purwokerto Selatan | 30.154 | 30.157 | 42.228,214 → 39.859,502 | 622,699 → 622,699 | 0 → 0 |
| Dukuhwaluh | 3.363 | 3.365 | 4.769,515 → 4.552,634 | 0 → 0 | 0 → 0 |

Total irisan jalan turun **7.121,935 m² (5,72%)**, dari 124.438,750 menjadi 117.316,815 m². Jumlah bangunan terkompilasi aktif tetap 92.062. Tabel ini adalah rekaman tahap audit pada `dd58972`; eksekusi di tahap berikutnya memakai geometri render saat itu, termasuk pertigaan Makam Ragasemangsang.

Luas per jenis adalah luas gabungan irisan pada satu tapak, sehingga pertemuan beberapa ruas tidak dihitung dua kali. Jalan memakai strip lebar mesh plus trotoar yang benar-benar dimodelkan. Sungai memakai strip lebar alur dan poligon sungai jika tersedia, rel memakai lebar ballast 5,6 m. Ini audit planimetris, bukan survei. Belokan alur dimodelkan sebagai gabungan strip per segmen dan tidak mengukur tebing, eave, atau objek jalanan kecil. Tapak landmark dihitung terpisah bila pipeline menyimpannya terpisah dari bangunan distrik. Pengelompokan landmark mengikuti paket kerja proyek, termasuk Baitussalam di paket Selatan.

- **Masjid Agung Baitussalam `w193845415`** — **80,760 → 0 m²** pada envelope apron/tapak terhadap Jalan Mesjid `w188861358`. Awal memakai ring OSM sebagai batas luar konservatif model lama, yang sudah memiliki inset dangkal. Akhir memakai ring model yang dipotong hanya di muka timur sebelum inset. Kedua kubah, aula, dan menara tetap. Lebar aspal 11,5 → 6,5 m mengikuti dua lajur satu arah yang terlihat di referensi April 2026 dan tertag di OSM. Kedua trotoar tetap.
- **Pasar Pon `w211929641`** — **562,065 → 483,347 m²**, penurunan terbesar berikutnya. Ruas servis kembali dari 3,5 ke 3,0 m. Kedua centerline jalan servis melintasi ring pasar di data. Bentuk tapak dan status jalan internal yang tersisa **UNKNOWN** tanpa foto yang menunjukkan denah akses pasar. Tidak ada geser, pemotongan tapak, atau penghapusan jalan.
- Persilangan yang sah dipisahkan sejak baseline dan tetap sama sesudah perubahan. Jalan beda elevasi: 58,711 m² Timur, 88,822 m² Barat, 67,860 m² Utara, 50,209 m² Selatan, 9,769 m² Dukuhwaluh; rel beda elevasi: 3.596,128 m² Barat, terutama kanopi peron `w1573340746` dengan `building=roof; layer=1`. Rel yang wajar masuk ke depo operasi tercatat tersendiri: 1.709,652 m² Barat. Tidak satu pun diklaim sebagai pengurangan benturan.
- Sisa irisan di luar koreksi lebar dan apron adalah kandidat **UNKNOWN**. Contoh: sungai di tapak `w900167087` (144,042 m²), dan irisan sekitar Pasar Wage `w190144901` (73,439 m²). Jangan memindahkan bangunan hanya dari hasil audit dua dimensi.

Bukti Mode Cerah miring: [Masjid sebelum](../screenshots/placement-before-alun-masjid.png) · [Masjid sesudah](../screenshots/placement-after-alun-masjid.png) · [Pasar Pon sebelum](../screenshots/placement-before-pasar-pon.png) · [Pasar Pon sesudah](../screenshots/placement-after-pasar-pon.png).
