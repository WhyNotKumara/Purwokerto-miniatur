# Panduan rekonstruksi landmark Purwokerto

1. Temukan pemilik model dengan `node scripts/who-owns.mjs <id>`. Baca poligon di `public/data/bespoke-shapes.json` dan cek akses serta bangunan tetangga di data distrik. Pertahankan data OSM mentah.
2. Isi dossier dari video atau foto yang bertanggal sebelum menyentuh model. Cantumkan sudut, waktu frame, dan sumber untuk tiap fakta. Catat konflik dan bagian yang belum terlihat. Dua tangkapan dari satu panorama adalah satu sumber.
3. Mulai dengan tapak, massa, bukaan, atap, dan arah hadap. Ukuran nyata perlu asal yang bisa diperiksa. Catat dimensi kerja model sebagai pendekatan dan pakai massa sederhana untuk bagian `UNKNOWN`.
4. Tempatkan satu bangunan dalam satu modul pemilik. Pakai material dan pembantu geometri yang sudah ada. Ganti hanya model lama milik bangunan itu. Gunakan jalan, tetangga, dan halaman sebagai pemeriksaan konteks sesuai lingkup yang disetujui.
5. Periksa jumlah model, batas tapak, kontak tanah, bukaan, dan geometri ganda. Render utara, timur, selatan, barat, dan atas. Bandingkan tiap sudut yang punya bukti, perbaiki sekali, lalu simpan render akhir. Tandai foto yang masih dibutuhkan.
6. Catat hasil dan batas pemeriksaan di kedua handoff. Simpan cara rollback khusus perubahan itu.

Metode pembanding adalah [playbook JakSim](https://github.com/alexandephilia/JakSim/blob/dc8f46d77480456005161fbe507603d5df3f0e4c/docs/reconstruction-playbook.md). Implementasi dan bahan visual berasal dari proyek Purwokerto.
