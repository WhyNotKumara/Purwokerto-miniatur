---
tags:
  - proyek
  - purwokertosim
  - bangunan
  - osm
---

# Gambar dan Kode Bangunan

Gambar di [[01-jaksim-referensi|JakSim]] tidak diambil sebagai gambar jadi. Bangunan dibentuk dari kode, bukan file model atau foto yang ditempel. Proyek: [[00-purwokertosim]].

## Sumber bentuk bangunan

1. Bentuk dasar bangunan dan jalan dari data OpenStreetMap. Tiap bangunan di OSM adalah poligon tapaknya, kadang ada data tinggi dan jumlah lantai. Kode mengubah poligon jadi balok 3D, lalu memberi fasad, jendela, atap secara prosedural pakai aturan per jenis bangunan: kantor kaca, ruko, rumah, dan seterusnya.
2. Foto hanya referensi riset, tidak dimasukkan ke proyek. Sebelum memodelkan tempat nyata, agent wajib melihat satelit dan Street View Google Maps semua sisi, foto pengguna di Places, mencatat sumbernya, lalu menulis kode yang meniru bentuknya: tinggi, model atap, warna, posisi papan nama. Aturan risetnya di [[05-rules-agents-md]] bagian 2.
3. Landmark terkenal seperti Monas dan Plaza Indonesia handcrafted, dikode khusus satu per satu mengikuti referensi foto, bukan hasil poligon OSM otomatis.
4. Logo brand memang file gambar, 205 logo di public/logos, tetapi dilarang ditempel datar seperti stiker. Logo dijadikan emblem 3D atau huruf timbul bercahaya di fasad.
5. File model .glb hanya boleh kalau bentuk prosedural tidak cukup setia.

## Pola yang sama untuk PurwokertoSim

1. Tapak bangunan dan jalan Purwokerto dari OpenStreetMap, gratis, datanya sudah ada.
2. Landmark Menara Teratai, Alun-alun, Stasiun Purwokerto, GOR Satria, Rita SuperMall, kampus UMP: riset foto dari Street View dan sumber resmi, lalu kode ditulis meniru bentuk aslinya.
3. Bangunan biasa, ruko, rumah, warung: dibangkitkan prosedural dari tapak OSM, tidak perlu foto satu per satu.
4. Logo lokal Trans Banyumas, UMP, Unsoed dari sumber resmi, dijadikan signage 3D.

Kesimpulan: yang dibutuhkan bukan koleksi gambar, tapi data OSM Purwokerto plus riset foto landmark.
