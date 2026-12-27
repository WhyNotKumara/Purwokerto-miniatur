# AGENTS.md — PurwokertoSim

Aturan kerja untuk agent AI dan manusia yang membangun PurwokertoSim, simulasi kota miniatur v0.1 lima wilayah: **Purwokerto Timur, Purwokerto Barat, Purwokerto Selatan, Purwokerto Utara, dan Dukuhwaluh (termasuk UMP)**, dengan **Gunung Slamet** sebagai latar utara dari data elevasi Copernicus. **Baturraden** (46,10 km² dari total 89,18 km²) dinonaktifkan sementara dari render, HUD, dan pemuatan wilayah v0.1 tanpa membuang datanya agar mudah diaktifkan kembali sebagai update versi berikutnya. Wilayah kecamatan lain menyusul ongoing setelah lima wilayah v0.1 selesai dan diterima Paduka Raja.

File ini ditaruh di root folder proyek. Konteks lengkap proyek ada di folder catatan purwokertosim, mulai 00-purwokertosim sampai 09-perintah-install-dan-fondasi. Status terakhir ada di tiga file handoff yang wajib selalu sinkron (`HANDOFF.md`, `docs/08-handoff.md`, dan `08-handoff.md` di vault Obsidian `C:\Users\marsa_kumara\Documents\Obsidian Vault\PwtMiniatur`), wajib dibaca sebelum bekerja dan diperbarui setiap selesai satu tahap sebelum berhenti.

Rules ini diadaptasi dari AGENTS.md JakSim, https://github.com/alexandephilia/JakSim, lisensi MIT. Konteks Jakarta diganti Purwokerto.

## 1. Scope dan otoritas

File ini titik masuk. Rules rinci ada di folder catatan purwokertosim, agent wajib membaca yang relevan sebelum edit: gaya di 02, bangunan di 03, tools di 04, rules asal di 05, wilayah di 06, keputusan di 07, status di 08, perintah di 09.

Detailing v0.1 dikerjakan **per bagian satu per satu** dengan urutan tetap:
1. **Purwokerto Timur** (GOR Satria dan sekitarnya; belum ada folder di `bahan/` → riset via web search foto 2022–2026)
2. **Purwokerto Barat** (Stasiun Purwokerto & rel aktif saja; saring `disused`, `abandoned`, `demolished`, `razed`, `construction`; **gerbang wajib**: menunggu Paduka Raja menyalin `bahan/stasiun-tugu/` — dilarang mulai Bagian 2 sebelum folder ada dan `00-readme.md` beserta seluruh fotonya dibaca)
3. **Purwokerto Utara** (koridor Jl. HR Bunyamin dan kampus Unsoed, signage Unsoed; wajib baca `bahan/kampus-ump-unsoed/unsoed-grendeng/00-readme.md` + 13 foto)
4. **Purwokerto Selatan** (Alun-alun kondisi sekarang, Masjid Agung, Pendopo, Menara Teratai, Rita SuperMall + signage, jalan belakang Rita tetap terbuka, serta **Makam Ragasemangsang** persis di tengah pertigaan Jl. Kabupaten × Jl. Raga Semangsang; wajib baca `bahan/alun-alun-rita/00-readme.md` + 8 foto)
5. **Dukuhwaluh & UMP** (UMP Kampus I, Masjid K.H. Ahmad Dahlan, auditorium, rektorat, gerbang, signage UMP; wajib baca `bahan/kampus-ump-unsoed/ump-dukuhwaluh/00-readme.md` + 18 foto)

Satu bagian wajib dikerjakan tuntas ujung ke ujung, diverifikasi, di-commit bersih, disinkronkan di ketiga handoff, lalu **berhenti dan laporkan untuk menunggu persetujuan Paduka Raja** sebelum pindah ke bagian berikutnya. Dilarang detailing semua wilayah sekaligus, dilarang menambah kecamatan baru sebelum lima wilayah ini diterima, dan dilarang klaim selesai hanya dari build yang lolos.

Kalau terhalang bukti yang hilang atau kegagalan tool, dokumentasikan penghambat persisnya, tandai bagian terdampak `UNKNOWN` atau `blocked`, dan tetap selesaikan semua yang bisa diverifikasi.

Download, clone, install, atau menjalankan kode luar hanya atas perintah eksplisit Paduka Raja yang menyebut langkahnya. Tanpa perintah itu, jangan.

## 2. Riset wajib, menebak dilarang

Sebelum memodelkan tempat nyata atau melakukan detailing kawasan mana pun, kumpulkan bukti foto asli keadaan sekarang (**2022 ke atas, utamakan 2026 bila ada**): utamakan folder referensi foto resmi `D:\PurwokertoMiniatur\bahan`, dilengkapi web search foto asli, atlas OSM lokal, satelit/oblique, Street View, foto pengguna Places (termasuk belakang dan atap), Mapillary/KartaView, Wikimedia, atau sumber resmi. Foto hanya dipakai sebagai referensi riset, **tidak ditempel jadi tekstur** dan **tidak didistribusikan sebagai aset**.

### Sumber referensi foto resmi: `D:\PurwokertoMiniatur\bahan`

Folder `D:\PurwokertoMiniatur\bahan` adalah **sumber referensi foto primer resmi** yang disediakan langsung oleh Paduka Raja (Google Maps satelit dan Google Street View April–Mei 2026, dengan beberapa item bertanda 2024 dan 2017). Enam aturan wajib berikut mengikat setiap sesi dan agent:

1. **Hanya referensi mata — tidak pernah jadi tekstur atau aset:** Foto hanya menjadi acuan mata untuk membangun ulang bangunan, bentuk dan warna atap, warna dinding, jendela/pintu 3D, serta signage 3D di kode. Dilarang menempel foto sebagai tekstur dan dilarang mendistribusikan foto sebagai aset.
2. **Wajib baca `00-readme.md` dan inspeksi seluruh foto sebelum detailing tiap bagian:**
   - **Bagian 1 — Purwokerto Timur:** belum ada folder di `bahan/` → gunakan web search foto asli 2022–2026 (utamakan 2026).
   - **Bagian 2 — Purwokerto Barat:** `bahan/stasiun-tugu/` — status: **menunggu disalin Paduka Raja**. **DILARANG mulai Bagian 2** sebelum folder `bahan/stasiun-tugu/` ada di disk dan `00-readme.md` beserta seluruh fotonya sudah dibaca.
   - **Bagian 3 — Purwokerto Utara:** `bahan/kampus-ump-unsoed/unsoed-grendeng/` (`13` foto + `00-readme.md`).
   - **Bagian 4 — Purwokerto Selatan:** `bahan/alun-alun-rita/` (`8` foto + `00-readme.md`).
   - **Bagian 5 — Dukuhwaluh & UMP:** `bahan/kampus-ump-unsoed/ump-dukuhwaluh/` (`18` foto + `00-readme.md`).
3. **Web search sebagai pelengkap & prioritas konflik:** Web search tetap melengkapi sudut yang belum tercakup di `bahan/` (terutama sisi belakang dan atap landmark, foto 2022 ke atas utamakan 2026; sumber, sudut pandang, dan tanggal dicatat di `docs/research/<slug>.md`). Jika foto di `bahan/` bertentangan dengan hasil web search, **foto `bahan/` menang** (lebih baru dan pilihan langsung Paduka Raja). Bagian tanpa bukti tetap ditandai `UNKNOWN`; dilarang menebak atau mengarang nama penyewa maupun signage.
4. **Disiplin foto lama (2017 & 2024 vs 2026):** Lima foto bertanda Mei 2017 di `ump-dukuhwaluh/` (`10-papan-petunjuk-fakultas-2017.jpg`, `11-fakultas-teknik-2017.jpg`, `12-gedung-q-fakultas-kedokteran-2017.jpg`, `13-gedung-atap-limasan-parkir-motor-2017.jpg`, `18-auditorium-ukhuwah-islamiyah-2017.jpg`) hanya acuan **bentuk dasar dan nama**; wajib verifikasi warna dan keadaan sekarang terhadap foto 2026 atau web search terlebih dahulu (nama gedung `#13` yang tidak terbaca tetap `UNKNOWN`). Di `unsoed-grendeng/`, perhatikan 3 foto 2024 (`#04` Jan 2024, `#09` Mar 2024, `#13` Feb 2024 busur abu-abu) dibanding `#05` Mei 2026 (busur merah-putih) → **ikuti keadaan Mei 2026**.
5. **Aturan ikonik `Makam Ragasemangsang`:** `Makam Ragasemangsang` adalah landmark kecil ikonik — wajib dimodelkan **PERSIS di tengah pertigaan Jl. Kabupaten × Jl. Raga Semangsang** (`bahan/alun-alun-rita/08-makam-ragasemangsang-di-pertigaan-jl-kabupaten-raga-semangsang.jpg`). **JANGAN** digeser ke tepi jalan dan **JANGAN** dihilangkan demi kelancaran jalan; jalan memang membelah mengitarinya. Beri label `Makam Ragasemangsang`, dan perlakukan cerita asal-usulnya sebagai **legenda warga**, bukan fakta pasti.
6. **Tercatat resmi lintas sesi:** `D:\PurwokertoMiniatur\bahan` dicatat resmi di `AGENTS.md` dan di ketiga file handoff yang selalu sinkron sebagai sumber referensi foto resmi untuk sesi-sesi berikutnya.

Dilarang bypass CAPTCHA. Dilarang mengarang elevasi, jembatan tanpa tag jembatan di OSM, tenant, signage, atau detail yang tidak terlihat; bagian tanpa bukti ditandai `UNKNOWN`. Sumber, sudut pandang, dan tanggal foto dicatat di `docs/research/<slug>.md`.

Landmark v0.1 yang wajib riset foto semua sisi sebelum dikode/didetail: GOR Satria, Stasiun Purwokerto, koridor Jl. HR Bunyamin & Unsoed, Alun-alun Purwokerto, Masjid Agung, Pendopo, Makam Ragasemangsang (persis di tengah pertigaan Jl. Kabupaten × Jl. Raga Semangsang), Menara Teratai, Rita SuperMall, serta Kampus I UMP di Dukuhwaluh (Masjid K.H. Ahmad Dahlan, auditorium, rektorat/Kantor Pusat, gerbang, tower, Gedung Prof. Baedhowi). Lokawisata Baturraden menyusul saat Baturraden diaktifkan kembali di versi berikutnya.

## 3. Kepemilikan dan OSM dulu

Sebelum edit, cek kepemilikan modul dan zona yang akan disentuh (`scripts/who-owns.mjs` dan `scripts/inspect-zone.mjs`).

Dilarang mengubah data mentah OSM dan Overture Maps hasil unduhan. Data mentah disimpan apa adanya sebagai sumber (diverifikasi SHA-256), sedangkan penyaringan data lama (`disused`, `abandoned`, `demolished`, `razed`, `construction`) dilakukan di pipeline kompilasi dengan jumlah tersaring dilaporkan per wilayah.

Dilarang menduplikasi owner atau modul bangunan yang sudah ada. Utamakan mengupgrade kit prosedural bersama daripada mesh sekali pakai.

## 4. Enam skala ruang, tidak pernah fasad saja

Setiap rekonstruksi dan detailing per bagian wajib mencakup:

1. Objek: massa utuh termasuk belakang, variasi bentuk dan warna atap (limasan, pelana, datar — tidak seragam merah), warna dinding bervariasi, jendela dan pintu geometri 3D menonjol atau menjorok (minimal 0,45 m pada landmark, bukan kotak polos), pembedaan jelas rumah, ruko, gedung besar, serta koridor komersial lebih mencolok daripada permukiman. Atap diperlakukan sebagai fasad kelima.
2. Persil: setback, apron, driveway, parkir, gerbang, pos jaga.
3. Lingkungan: nol tanah krem kosong / lahan tak terklasifikasi; sawah, rumput, pekarangan, trotoar, marka jalan, zebra cross nyata; pohon dan vegetasi rapat di pekarangan, pinggir jalan, dan ruang terbuka dengan variasi ukuran dan bentuk (bukan titik jarang dan bukan bola permen karet).
4. Kompleks: relasi podium dan menara, lubang nyata untuk atrium dan halaman dalam, jalan belakang Rita SuperMall tetap terbuka dan tidak menyatu dengan gedung.
5. Koridor dan jaringan: semua jalan dan gang dari OSM tampil di semua tingkat zoom (laporkan jumlah segmen jalan dan gang tiap bagian; gang yang tidak ada di OSM jangan dikarang, laporkan sebagai kekurangan data), halte Trans Banyumas, rel dan Stasiun Purwokerto aktif saja. Di pertigaan Jl. Kabupaten × Jl. Raga Semangsang, jalur jalan wajib membelah mengitari **Makam Ragasemangsang** yang berdiri persis di tengah pertigaan (jangan digeser ke tepi jalan dan jangan dihilangkan demi kelancaran jalan). Sungai turun ke dasar alur di bawah permukaan tanah dengan tebing dan tanggul sehingga air tidak menimpa jalan/bangunan; jembatan di setiap penyeberangan jalan, gang, dan rel bertag jembatan di OSM (dek setinggi jalan, pagar pembatas, tiang penyangga jika lebar, kendaraan & pejalan kaki lewat di atas dek). Penyeberangan air tanpa tag jembatan jangan dikarang jembatannya — laporkan sebagai `UNKNOWN`.
6. Distrik: tata bahasa kawasan Purwokerto dan Dukuhwaluh, elevasi tanah akurat dari data Copernicus. Gunung Slamet wajib tetap ada sejak versi 0.1 sebagai latar utara dari data elevasi Copernicus, puncaknya penanda arah utara kota. Baturraden (dan datanya) disimpan utuh untuk diaktifkan kembali sebagai update versi berikutnya; penambahan wilayah lain juga dilakukan satu per satu menaikkan versi dan dicatat di ketiga handoff.

## 5. Signage dan penyewa autentik, provenance wajib

Tiap penyewa dan tempat membawa provenance: `verified`, `named`, atau `simulated`. Situs Tier A, landmark, dan tempat resmi hanya identitas berbasis bukti, tanpa penyewa atau signage karangan. Merek dagang **Gacoan** dan **Dikichi** dikecualikan dulu, jangan dibuat signage-nya.

Signage harus emblem pahatan 3D, huruf channel/timbul 3D, atau lightbox resmi berbingkai, dibangun ulang di kode mengacu foto referensi resmi `D:\PurwokertoMiniatur\bahan` dan sumber resmi (bukan tempelan foto). Logo Trans Banyumas, UMP, Unsoed diambil dari sumber resmi. Dilarang papan stiker PNG datar. Untuk `Makam Ragasemangsang`, gunakan label `Makam Ragasemangsang` dan perlakukan cerita asal-usulnya sebagai legenda warga, bukan fakta pasti.

Yang tidak disalin dari JakSim: zonasi RDTR DKI Jakarta, logo brand Jakarta, TransJakarta, KRL, MRT. Penggantinya Trans Banyumas, angkot, kereta di Stasiun Purwokerto.

## 6. Aset prosedural dulu

Aset dibangun di kode, modul ES. Bangunan biasa, ruko, rumah, warung dibangkitkan prosedural dari tapak OSM + Overture Maps. Jumlah bangunan tiap bagian wajib dilaporkan dan **tidak boleh berkurang** dari data OSM + Overture yang sudah ada (pemuatan bertahap dan LOD boleh, memotong data tidak boleh). Kendaraan, pohon, pejalan kaki, props jalanan prosedural dari kode. Landmark dikode khusus mengikuti foto referensi.

Model .glb selektif hanya kalau kesetiaan prosedural tidak cukup, dan alasannya dicatat.

## 7. Determinisme dan disiplin shader

Nol kunci shader patch literal baru. Nol `Math.random`, wajib deterministik ber-seed. State simulasi otoritatif, rendering dan fisika hanya merepresentasikannya. Mesh harus tetap patuh cakupan bencana dan selaras affordance semantik seperti pintu masuk nyata, drop-off, parkir.

Gaya visual diorama arsitektur miniatur, Mode Cerah terang dengan bayangan tegas dan tilt-shift miniatur, mengacu **hanya** pada screenshot resmi JakSim di `_reference/JakSim/docs/screenshots`. Dua mode Realism dan Ilustrasi cel, default `ilustrasi` yang ringan untuk laptop Paduka Raja ASUS Vivobook Go 14 RAM 8 GB grafis terintegrasi: 5 wilayah v0.1 dimuat bertahap dengan LOD tanpa memotong data.

## 8. Verifikasi sebelum klaim selesai

Tiap tahap/bagian selesai wajib:
1. Menjalankan `npm run check` hingga lolos penuh dan tes per situs untuk Tier A.
2. Menangkap dan menginspeksi screenshot bukti Mode Cerah miring dari beberapa sudut (termasuk denah, oblique, grazing, atap, dan sudut landmark) melawan referensi `_reference/JakSim/docs/screenshots` dan foto riset. Hapus screenshot sementara, simpan hanya bukti resmi bila diminta.
3. Memperbarui dan menyinkronkan ketiga handoff (`HANDOFF.md`, `docs/08-handoff.md`, dan `08-handoff.md` di vault Obsidian): tahap selesai dipindah, langkah berikutnya ditulis persis, tanggal diperbarui. Jika berhenti di tengah bagian, wajib menulis file apa yang disentuh, yang sudah jalan, yang belum terverifikasi, dan perintah terakhir beserta hasilnya.
4. Membuat commit bersih, lalu berhenti dan melaporkan status jujur (termasuk `UNKNOWN` dan kekurangan data) untuk menunggu persetujuan Paduka Raja sebelum lanjut bagian berikutnya.

## 9. Kebersihan git

Stage dan commit hanya file yang diubah agent sendiri, per tahap dengan pesan jelas. Dilarang stash, reset, atau membersihkan kerja orang lain. Dilarang force-push. Tinggalkan tree bersih dari artefak sementara.

## Boleh dan tidak boleh

Agent boleh menambah landmark, persil, props, kendaraan, sistem simulasi, jenis bencana, dan memakai penyewa simulasi hanya di luar Tier A.

Agent tidak boleh menebak arsitektur tak terlihat, bypass CAPTCHA, edit data OSM mentah, menduplikasi owner, kerja fasad saja, signage stiker datar, penyewa Tier A karangan, menambah Math.random atau kunci shader patch baru, berhenti di kerja sebagian, klaim selesai tanpa verifikasi, operasi git destruktif, atau download dan install kode luar tanpa perintah eksplisit Paduka Raja.
