---
tags:
  - proyek
  - purwokertosim
status: rencana
dibaca: 2026-12-25
---

# PurwokertoSim

Proyek simulasi kota miniatur seperti [[01-jaksim-referensi|JakSim]], versi Purwokerto. Catatan di folder ini dibuat supaya semua AI bisa membaca konteks proyek dari Obsidian.

## Cakupan wilayah

1. Empat kecamatan kota Purwokerto semuanya: Purwokerto Utara, Purwokerto Barat, Purwokerto Selatan, Purwokerto Timur. Diputuskan Paduka Raja 25 Desember 2026.
2. Dukuhwaluh, desa di Kecamatan Kembaran, lokasi kampus UMP.
3. Baturraden, kecamatan di utara, kaki Gunung Slamet.

Wilayah lain di luar enam itu menyusul belakangan, ongoing setelah cakupan awal ini jalan.

Versi awal ini versi 0.1, diputuskan Paduka Raja 25 Desember 2026. Update berikutnya menambah kecamatan satu per satu, tiap penambahan wilayah menaikkan versi dan dicatat di [[08-handoff]].

Gunung Slamet wajib ada sebagai latar utara: Baturraden di kakinya, elevasi dari data Copernicus membuat lerengnya naik ke arah gunung, dan puncaknya jadi penanda arah utara kota. Di versi 0.1 gunungnya tampil sebagai latar elevasi dan siluet dari data ketinggian, detail kawah dan jalur pendakian menyusul saat wilayah utara diperluas.

Tiga wilayah itu satu koridor selatan ke utara: Purwokerto, Dukuhwaluh, Baturraden. Jalan utamanya nyambung, jadi simulasinya satu kota yang hidup, bukan tiga potongan terpisah.

## Urutan bangun

1. Fondasi: fork struktur JakSim, ambil data OSM dan elevasi tiga wilayah, buktikan peta dasar tampil benar.
2. Satu kawasan percontohan sampai jadi: Alun-alun Purwokerto dan sekitarnya, lengkap bangunan prosedural, jalan, kendaraan, siang malam.
3. Perluas ke Dukuhwaluh dan kampus UMP.
4. Terakhir Baturraden dengan elevasi dan hutannya, karena paling beda teknisnya.

Status: belum mulai. Fondasi tahap pertama berarti download repo JakSim dan data OSM ke VM lalu menjalankannya, menunggu perintah eksplisit Paduka Raja yang menyebut langkah itu.

## Isi folder ini

- [[01-jaksim-referensi]] — JakSim itu apa, skala, lisensi, postingan Threads-nya.
- [[02-gaya-diorama-miniatur]] — nama gaya gedungnya dan ciri-cirinya.
- [[03-gambar-dan-kode-bangunan]] — gambarnya dari mana, bagaimana AI mengkode bangunan.
- [[04-tools-dan-teknologi]] — tools JakSim, cara menjalankan, struktur file.
- [[05-rules-agents-md]] — rules AGENTS.md JakSim sembilan bagian.
- [[06-wilayah-purwokerto-dukuhwaluh-baturraden]] — landmark, transportasi, tantangan tiap wilayah.
- [[07-keputusan-terbuka]] — keputusan yang masih menunggu Paduka Raja.
- [[08-handoff]] — status terakhir proyek, wajib dibaca dan diperbarui tiap AI yang melanjutkan.
- [[09-perintah-install-dan-fondasi]] — semua perintah install, unduh peta, dan prompt fondasi.
- AGENTS.md — file rules siap pakai versi Purwokerto, taruh di root folder proyek, bukan di vault saja.

## Prinsip proyek

- Rules [[05-rules-agents-md|AGENTS.md JakSim]] dipakai persis sebagai fondasi, konteks Jakarta diganti Purwokerto.
- Bangunan dibentuk dari kode, bukan file model atau foto tempelan. Lihat [[03-gambar-dan-kode-bangunan]].
- Gaya visual diorama miniatur. Lihat [[02-gaya-diorama-miniatur]].
- Lisensi JakSim MIT, boleh di-fork. Data peta turunan OpenStreetMap, kredit ke kontributor OpenStreetMap.
