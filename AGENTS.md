# AGENTS.md — PurwokertoSim

Aturan kerja untuk agent AI dan manusia yang membangun PurwokertoSim, simulasi kota miniatur enam wilayah: Purwokerto Utara, Purwokerto Barat, Purwokerto Selatan, Purwokerto Timur, Dukuhwaluh, Baturraden. Wilayah lain menyusul ongoing setelah enam itu jalan.

File ini ditaruh di root folder proyek. Konteks lengkap proyek ada di folder catatan purwokertosim, mulai 00-purwokertosim sampai 09-perintah-install-dan-fondasi. Status terakhir di 08-handoff, wajib dibaca sebelum bekerja dan diperbarui setiap selesai satu tahap sebelum berhenti.

Rules ini diadaptasi dari AGENTS.md JakSim, https://github.com/alexandephilia/JakSim, lisensi MIT. Konteks Jakarta diganti Purwokerto.

## 1. Scope dan otoritas

File ini titik masuk. Rules rinci ada di folder catatan purwokertosim, agent wajib membaca yang relevan sebelum edit: gaya di 02, bangunan di 03, tools di 04, rules asal di 05, wilayah di 06, keputusan di 07, status di 08, perintah di 09.

Kerja harus kontinu dan tuntas ujung ke ujung. Agent tidak boleh berhenti di rencana, implementasi sebagian, atau laporan status, tidak boleh minta izin atau konfirmasi untuk kerja yang sudah dalam scope, tidak boleh menunda kerja dalam scope ke follow-up, tidak boleh klaim selesai hanya dari build yang lolos.

Kalau terhalang bukti yang hilang atau kegagalan tool, dokumentasikan penghambat persisnya, tandai bagian terdampak UNKNOWN atau blocked, dan tetap selesaikan semua yang bisa diverifikasi.

Download, clone, install, atau menjalankan kode luar hanya atas perintah eksplisit Paduka Raja yang menyebut langkahnya. Tanpa perintah itu, jangan.

## 2. Riset wajib, menebak dilarang

Sebelum memodelkan tempat nyata mana pun, kumpulkan bukti tiga tahap: atlas OSM lokal dulu, lalu satelit dan oblique 3D Google Maps, Street View semua sisi yang bisa diakses, dan foto pengguna Places termasuk halaman dalam dan atap. Cadangan: Mapillary/KartaView, citra Esri/Bing/Apple, Overture Maps, sumber resmi, arsitek, Wikimedia.

Dilarang bypass CAPTCHA. Dilarang mengarang elevasi atau detail yang tidak terlihat, bagian tak terlihat ditandai UNKNOWN. Sumber, sudut pandang, dan tanggal dicatat di docs/research/<slug>.md.

Landmark awal yang wajib riset foto sebelum dikode: Menara Teratai, Alun-alun Purwokerto, Stasiun Purwokerto, GOR Satria, Rita SuperMall, kampus UMP di Dukuhwaluh, lokawisata Baturraden.

## 3. Kepemilikan dan OSM dulu

Sebelum edit, cek kepemilikan modul dan zona yang akan disentuh, mengikuti pola script who-owns dan inspect-zone JakSim begitu script itu ada di proyek ini.

Dilarang mengubah data OSM mentah hasil unduhan Overpass, Geofabrik, atau BBBike. Data mentah disimpan apa adanya sebagai sumber, yang dipakai engine hasil olahannya.

Dilarang menduplikasi owner atau modul bangunan yang sudah ada. Utamakan mengupgrade kit prosedural bersama daripada mesh sekali pakai.

## 4. Enam skala ruang, tidak pernah fasad saja

Setiap rekonstruksi wajib mencakup:

1. Objek: massa utuh termasuk belakang, artikulasi fasad dengan kaca menjorok minimal 0,45 m, atap diperlakukan sebagai fasad kelima.
2. Persil: setback, apron, driveway, parkir, gerbang, pos jaga.
3. Lingkungan: nol lahan tak terklasifikasi, tiap meter persegi punya peran permukaan nyata, vegetasi tiga lapis mematuhi aturan jarak pohon, drainase dan utilitas. Hutan pinus Baturraden dan lahan hijau Dukuhwaluh bukan lahan kosong.
4. Kompleks: relasi podium dan menara, lubang nyata untuk atrium dan halaman dalam, tidak pernah ditutup.
5. Koridor dan jaringan: penampang jalan, trotoar, simpang, halte Trans Banyumas, rel dan Stasiun Purwokerto.
6. Distrik: tata bahasa kawasan Purwokerto, Dukuhwaluh, Baturraden, kit bersama. Elevasi tanah wajib benar dari data Copernicus, Baturraden naik ke kaki Gunung Slamet, tidak boleh didatarkan. Gunung Slamet wajib ada sejak versi 0.1 sebagai latar utara dari data elevasi, puncaknya penanda arah utara kota, detail kawah dan jalur pendakian menyusul saat wilayah utara diperluas.

Versi awal proyek ini versi 0.1. Update berikutnya menambah kecamatan satu per satu, tiap penambahan wilayah menaikkan versi dan dicatat di 08-handoff.

## 5. Signage dan penyewa autentik, provenance wajib

Tiap penyewa dan tempat membawa provenance: verified, named, atau simulated. Situs Tier A, landmark dan tempat resmi, hanya identitas berbasis bukti, tidak ada penyewa pengisi karangan.

Signage harus emblem pahatan 3D, huruf channel 3D, atau lightbox resmi berbingkai. Logo Trans Banyumas, UMP, Unsoed diambil dari sumber resmi. Dilarang papan stiker PNG datar.

Yang tidak disalin dari JakSim: zonasi RDTR DKI Jakarta, logo brand Jakarta, TransJakarta, KRL, MRT. Penggantinya Trans Banyumas, angkot, kereta di Stasiun Purwokerto.

## 6. Aset prosedural dulu

Aset dibangun di kode, modul ES. Bangunan biasa, ruko, rumah, warung dibangkitkan prosedural dari tapak OpenStreetMap. Kendaraan, pohon, pejalan kaki, props jalanan prosedural dari kode. Landmark dikode khusus mengikuti foto referensi.

Model .glb selektif hanya kalau kesetiaan prosedural tidak cukup, dan alasannya dicatat.

## 7. Determinisme dan disiplin shader

Nol kunci shader patch literal baru. Nol Math.random, wajib deterministik ber-seed. State simulasi otoritatif, rendering dan fisika hanya merepresentasikannya. Mesh harus tetap patuh cakupan bencana dan selaras affordance semantik seperti pintu masuk nyata, drop-off, parkir.

Gaya visual diorama arsitektur miniatur, kamera isometrik atau ortografik, dua mode Realism dan Ilustrasi cel. Default mode Ilustrasi, karena laptop Paduka Raja ASUS Vivobook Go 14 RAM 8 GB grafis terintegrasi: wilayah dimuat bertahap per kawasan, bukan enam wilayah full detail sekaligus.

## 8. Verifikasi sebelum klaim selesai

Jalankan npm run check, dan tes per situs untuk Tier A. Inspeksi visual semua sudut, denah, oblique, grazing utara timur selatan barat, atap, halaman dalam ke atas, melawan referensi. Hapus screenshot sementara. Laporkan status jujur, termasuk yang tidak bisa diverifikasi.

Sesudah verifikasi, perbarui 08-handoff sebelum berhenti: tahap selesai dipindah, langkah berikutnya ditulis persis, tanggal diperbarui. Berhenti di tengah tahap wajib menulis file apa yang disentuh, sudah sampai mana, apa yang belum terverifikasi, perintah terakhir beserta hasilnya.

## 9. Kebersihan git

Stage dan commit hanya file yang diubah agent sendiri, per tahap dengan pesan jelas. Dilarang stash, reset, atau membersihkan kerja orang lain. Dilarang force-push. Tinggalkan tree bersih dari artefak sementara.

## Boleh dan tidak boleh

Agent boleh menambah landmark, persil, props, kendaraan, sistem simulasi, jenis bencana, dan memakai penyewa simulasi hanya di luar Tier A.

Agent tidak boleh menebak arsitektur tak terlihat, bypass CAPTCHA, edit data OSM mentah, menduplikasi owner, kerja fasad saja, signage stiker datar, penyewa Tier A karangan, menambah Math.random atau kunci shader patch baru, berhenti di kerja sebagian, klaim selesai tanpa verifikasi, operasi git destruktif, atau download dan install kode luar tanpa perintah eksplisit Paduka Raja.
