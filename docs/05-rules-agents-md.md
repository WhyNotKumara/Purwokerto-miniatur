---
tags:
  - proyek
  - purwokertosim
  - rules
  - agents-md
sumber: https://github.com/alexandephilia/JakSim/blob/main/AGENTS.md
---

# Rules AGENTS.md JakSim

File AGENTS.md di repo [[01-jaksim-referensi|JakSim]], 103 baris, sekitar 15,3 KB, adalah buku aturan untuk agent AI dan manusia yang berkontribusi. Ada juga CLAUDE.md dan set docs modular yang ditunjuknya.

Untuk [[00-purwokertosim]], rules ini dipakai persis sebagai fondasi, konteks Jakarta diganti Purwokerto. Ini bagian paling berharga dari repo JakSim, karena rules inilah yang membuat agent bisa kerja rapi.

## Sembilan bagian rules

1. Scope dan otoritas. AGENTS.md titik masuk, rules rinci di docs tertaut (playbook rekonstruksi, konstitusi simulasi, arsitektur reaktivitas dunia, rekonstruksi situs, dan lain-lain), agent wajib membaca yang relevan sebelum edit. Kerja harus kontinu dan tuntas ujung ke ujung: tidak boleh berhenti di rencana, implementasi sebagian, atau laporan status, tidak boleh minta izin atau konfirmasi untuk kerja yang sudah dalam scope, tidak boleh menunda kerja dalam scope ke follow-up, tidak boleh klaim selesai hanya dari build yang lolos. Kalau terhalang bukti yang hilang atau kegagalan tool, dokumentasikan penghambat persisnya, tandai bagian terdampak UNKNOWN atau blocked, dan tetap selesaikan semua yang bisa diverifikasi.
2. Riset wajib, menebak dilarang. Sebelum memodelkan tempat nyata mana pun, kumpulkan bukti tiga tahap: atlas OSM lokal dulu, lalu satelit dan oblique 3D Google Maps, Street View semua sisi yang bisa diakses, dan foto pengguna Places (halaman dalam, atap). Cadangan: Mapillary/KartaView, citra Esri/Bing/Apple, Overture/RDTR, sumber resmi, arsitek, Wikimedia. Dilarang bypass CAPTCHA, dilarang mengarang elevasi atau detail yang tidak terlihat, bagian tak terlihat ditandai UNKNOWN. Sumber, sudut pandang, tanggal dicatat di docs/research/<slug>.md. Penerapannya di [[03-gambar-dan-kode-bangunan]].
3. Kepemilikan dan OSM dulu. Sebelum edit, jalankan node scripts/who-owns.mjs <query> dan node scripts/inspect-zone.mjs. Dilarang mengubah data OSM mentah, dilarang menduplikasi owner atau modul bangunan yang sudah ada, utamakan mengupgrade kit prosedural bersama daripada mesh sekali pakai.
4. Enam skala ruang, tidak pernah fasad saja. Setiap rekonstruksi wajib mencakup: (1) objek, massa utuh termasuk belakang, artikulasi fasad dengan kaca menjorok minimal 0,45 m, atap diperlakukan sebagai fasad kelima; (2) persil, setback, apron, driveway, parkir, gerbang, pos jaga, lewat getBuildingSiteContext() dan ledger persil; (3) lingkungan, nol lahan tak terklasifikasi, tiap meter persegi punya peran permukaan nyata, vegetasi tiga lapis mematuhi aturan jarak pohon, drainase dan utilitas; (4) kompleks, relasi podium dan menara, lubang nyata untuk atrium dan halaman dalam, tidak pernah ditutup; (5) koridor dan jaringan, penampang jalan, trotoar, simpang, JPO, halte, rel; (6) distrik, tata bahasa kawasan Jakarta, kit bersama.
5. Signage dan penyewa autentik, provenance wajib. Tiap penyewa dan tempat membawa provenance: verified, named, atau simulated. Situs Tier A hanya identitas berbasis bukti, tidak ada penyewa pengisi karangan. Signage harus emblem pahatan 3D, huruf channel 3D, atau lightbox resmi berbingkai lewat registry dan public/logos, tidak pernah papan stiker PNG datar.
6. Aset prosedural dulu. Aset dibangun di kode, modul ES di src/. Model .glb selektif hanya kalau kesetiaan prosedural tidak cukup.
7. Determinisme dan disiplin shader. Nol kunci shader patch literal baru, nol Math.random, wajib deterministik ber-seed, state simulasi otoritatif dan rendering serta fisika hanya merepresentasikannya, mesh harus tetap patuh cakupan bencana dan selaras affordance semantik seperti pintu masuk nyata, drop-off, parkir.
8. Verifikasi sebelum klaim selesai. Jalankan npm run check dan tes per situs untuk Tier A, inspeksi visual semua sudut (denah, oblique, grazing utara timur selatan barat, atap, halaman dalam ke atas) lewat window.__setArchDebugMode dan window.__inspectTarget melawan referensi, hapus screenshot sementara, laporkan status jujur termasuk yang tidak bisa diverifikasi.
9. Kebersihan git. Stage dan commit hanya file yang diubah agent sendiri, dilarang stash, reset, atau membersihkan kerja orang lain, dilarang force-push, tinggalkan tree bersih dari artefak sementara.

## Boleh dan tidak boleh

Agent boleh fork dan PR, menambah landmark, persil, props, kendaraan, sistem simulasi, jenis bencana, dengan tangan atau Gemini, Claude, Codex, Devin, dan memakai penyewa simulasi hanya di luar Tier A.

Agent tidak boleh menebak arsitektur tak terlihat, bypass CAPTCHA, edit data OSM mentah, menduplikasi owner, kerja fasad saja, signage stiker datar, penyewa Tier A karangan, menambah Math.random atau kunci shader patch baru, berhenti di kerja sebagian, klaim selesai tanpa verifikasi, atau operasi git destruktif.

Catatan: rules itu aturan kontributor untuk kerja di dalam repo, bukan rules main simulasinya.
