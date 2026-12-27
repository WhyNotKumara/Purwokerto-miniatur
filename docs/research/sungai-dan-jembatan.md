# Sungai dan jembatan v0.1

Riset 25 Desember 2026 memakai ekstrak OSM lokal bertanggal 25 Desember 2026 dan inventaris DPU Banyumas. Jembatan bukti dekat Alun-alun memakai way OSM w189172332 (Jalan Jenderal Sudirman, bridge=yes, layer=1, lanes=4) yang memotong w194063072 (Kali Kranji). DPU mencatat jembatan KB.33.002.343.06 pada ruas yang sama dengan lebar 15,8 m, panjang tercatat 19,8 m, dua bentang, gelagar komposit dan lantai pelat beton. Panjang dek di model mengikuti ujung way OSM. Entri DPU menautkan foto lapangan bertanggal 12 Desember 2022 menurut nama file dan tautan Street View.

- [Inventaris DPU Banyumas, Jembatan Kali Kranji](https://dpubanyumas.anindyakarya.co.id/jembatan/detail/450)
- [OSM jalan Jenderal Sudirman](https://www.openstreetmap.org/way/189172332)
- [OSM Kali Kranji](https://www.openstreetmap.org/way/194063072)

Profil alur prosedural berada di bawah grade Copernicus. Lebar memakai tag OSM bila ada dan ukuran model per kelas bila kosong. Kedalaman terukur, debit, material tebing, posisi pilar dari foto, serta tanggul yang sesungguhnya berstatus **UNKNOWN** jika belum ada bukti. Street View dari tautan DPU dan foto individualnya gagal dibuka melalui alat riset. Perpotongan tanpa tag jembatan tercatat di world-index.json sebagai unknownWaterCrossings. Way saluran bertanda tertutup, terowongan, atau jembatan air dikeluarkan dari pemotongan medan terbuka.

Di Baturraden, dua poligon natural=water dan water=river yang masuk hasil olahan, Sungai Gumawang (w197162445) dan Curug Pinang (w916796103), memakai cincin air OSM untuk memotong medan. Kedua area ikut masuk mesh air di bawah tepi alur. Jalur Gumawang dan Curug Pinang yang melintas di dalam poligon memakai permukaan poligon tersebut.
