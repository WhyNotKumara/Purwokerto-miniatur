---
tags:
  - proyek
  - purwokertosim
  - perintah
  - install
diperbarui: 2026-12-25
---

# Perintah Install dan Fondasi

Semua perintah untuk memulai [[00-purwokertosim]], supaya AI mana pun, agy, Codex, atau Cuking, tinggal mengikuti file ini. Status proyek di [[08-handoff]], rules kerjanya di [[05-rules-agents-md]]. Semua sumber data dan tools di file ini gratis.

## Syarat sebelum mulai

1. Perintah eksplisit Paduka Raja memulai fondasi, yang menyebut langkah download JakSim dan data OSM enam wilayah lalu menjalankannya. Tanpa perintah itu, jangan download, clone, install, atau menjalankan kode luar apa pun.
2. Node.js 18 ke atas terpasang. Kalau belum, pasang hanya dari nodejs.org resmi, laporkan dulu ke Paduka Raja.
3. Git terpasang.
4. Ruang disk cukup, ratusan megabyte sampai lebih untuk repo, dependensi, dan data peta.
5. Folder proyek di drive D laptop Paduka Raja, misalnya D:\PurwokertoSim, supaya drive C tidak penuh. Folder catatan purwokertosim disalin ke dalam folder proyek sebagai subfolder docs, supaya konteks ikut ke mana pun proyek dipindah.

## Prompt pertama ke agent, cek dulu tanpa mengubah apa pun

Baca seluruh folder purwokertosim di proyek ini, mulai 00-purwokertosim sampai 09-perintah-install-dan-fondasi, sebelum bekerja. Laporkan dulu pemahamanmu: tujuan proyek, cakupan enam wilayah, yang sudah selesai, yang belum, dan langkah berikutnya menurut handoff. Jangan download, clone, install, atau mengubah file apa pun sebelum aku setuju laporanmu benar.

## Prompt fondasi, sesudah laporan agent benar

Mulai fondasi PurwokertoSim. Clone repo https://github.com/alexandephilia/JakSim ke folder proyek ini sebagai referensi struktur, lisensinya MIT. Lalu siapkan struktur proyek kita mengikuti pola JakSim, unduh data OpenStreetMap dan elevasi Copernicus untuk enam wilayah: Purwokerto Utara, Purwokerto Barat, Purwokerto Selatan, Purwokerto Timur, Dukuhwaluh, Baturraden. Olah datanya, buktikan peta dasar enam wilayah tampil benar di browser mode Ilustrasi, laporkan hasilnya dengan screenshot, lalu perbarui 08-handoff. Ikuti rules di 05-rules-agents-md, jangan mengubah data OSM mentah, jangan menebak yang tidak terlihat.

## Unduh data peta OpenStreetMap, gratis

Yang diunduh data OpenStreetMap enam wilayah, bukan gambar peta. Diunduh sekali saat fondasi, diolah, disimpan di proyek, browser memuat hasil olahannya. Unduh ulang hanya saat memperbarui data atau memperluas wilayah.

Tiga jalur resmi:

1. Overpass API, jalur utama untuk wilayah tertentu. Query per kecamatan: Purwokerto Utara, Purwokerto Barat, Purwokerto Selatan, Purwokerto Timur, Baturraden, dan Dukuhwaluh sebagai desa di Kecamatan Kembaran. Hasilnya data mentah bangunan, jalan, rel, sungai, lahan, belasan sampai puluhan megabyte per wilayah. Gratis, lisensi ODbL, syarat atribusi kontributor OpenStreetMap, jangan membebani server publik dengan query raksasa berulang.
2. Geofabrik, ekstrak siap unduh Indonesia, Jawa, Jawa Tengah, gratis. File provinsi besar, dipotong ke enam wilayah pakai osmium. Cocok untuk perluasan ongoing.
3. BBBike extract, memilih kotak di peta lalu mengunduh isinya, gratis ukuran wajar. Cocok percobaan kecil satu kawasan, misalnya Alun-alun dan sekitarnya.

Data mentah hasil unduhan tidak boleh diubah, rules [[05-rules-agents-md]] nomor 3. Yang dipakai engine hasil olahannya, data mentah disimpan apa adanya sebagai sumber.

## Unduh data elevasi, gratis

Elevasi Copernicus DEM dari program Copernicus Uni Eropa, data terbuka gratis, cukup atribusi. Diunduh per petak enam wilayah, diolah jadi peta ketinggian tanah. Wajib benar untuk Baturraden yang naik ke kaki Gunung Slamet, lihat [[06-wilayah-purwokerto-dukuhwaluh-baturraden]].

## Install dan menjalankan proyek

Mengikuti pola JakSim, lihat [[04-tools-dan-teknologi]]:

1. npm install, menarik dependensi Three.js, Vite, Rapier3D, semuanya open-source gratis.
2. npm run dev, lalu buka http://127.0.0.1:8098/ di browser WebGL2.
3. npm run build untuk produksi, npm run preview untuk pratinjau hasil build.
4. npm run check untuk verifikasi, tes plus audit performa dan geo plus build, wajib sebelum klaim selesai menurut rules nomor 8.
5. npm run e2e:architecture untuk tes arsitektur.

Catatan laptop Paduka Raja, ASUS Vivobook Go 14 RAM 8 GB grafis terintegrasi: cukup untuk membangun dan memainkan, default tampilan mode Ilustrasi, wilayah dimuat bertahap per kawasan, aplikasi berat lain ditutup saat dev server dan browser jalan. Mode Realism dengan efek penuh akan menurunkan frame rate.

## Install Codex CLI Windows, agent kedua

Pilih satu jalur saja, jangan dua-duanya. Kerja utama di agy, Codex CLI agent kedua.

Jalur installer resmi OpenAI, buka PowerShell baru:

powershell -ExecutionPolicy ByPass -c "irm https://chatgpt.com/codex/install.ps1 | iex"

Jalur npm, kalau Node.js sudah terpasang:

npm install -g @openai/codex

Sesudah terpasang: tutup PowerShell, buka yang baru, ketik codex --version. Masuk folder proyek, ketik codex, pilih Sign in with ChatGPT memakai akun berplan Plus ke atas, karena CLI tidak termasuk plan Free. Setup sandbox Windows pertama kali itu normal, ikuti saja. Update dengan perintah install yang sama atau codex update. WSL tidak wajib, Codex jalan native di Windows.

## Biaya

Semua gratis: OpenStreetMap dan Overpass, Geofabrik, BBBike, elevasi Copernicus, Overture Maps, JakSim lisensi MIT, Three.js, Vite, Rapier3D, tier gratis Vercel. Yang berpotensi berbayar hanya alat kerja: kuota agy, ChatGPT Plus untuk Codex sesudah bulan gratisnya habis pertengahan Januari 2027, server atau domain sendiri kalau proyek membesar. Fondasi sampai kawasan percontohan Alun-alun bisa jalan tanpa keluar uang.

## Sesudah fondasi jalan

1. Perbarui [[08-handoff]]: fondasi pindah ke Sudah selesai, langkah berikutnya kawasan percontohan Alun-alun Purwokerto.
2. Commit git per tahap dengan pesan jelas, supaya AI berikutnya bisa melihat riwayatnya.
3. Lanjut urutan di [[00-purwokertosim]]: Alun-alun, Dukuhwaluh dan kampus UMP, Baturraden.
