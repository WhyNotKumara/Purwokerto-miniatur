---
tags:
  - proyek
  - purwokertosim
  - jaksim
  - referensi
sumber:
  - https://github.com/alexandephilia/JakSim
  - https://www.threads.com/@0xnihilist/post/DgmtQ7vkaci
dibaca: 2026-12-25
---

# JakSim sebagai Referensi

Repo dibaca baca-saja pada 25 Desember 2026, tanpa login, tanpa download, tanpa clone, tanpa install. Proyek Paduka Raja: [[00-purwokertosim]].

## JakSim itu apa

- Repo: https://github.com/alexandephilia/JakSim
- Demo live: jaksim-chi.vercel.app
- Lisensi: MIT, Copyright 2026 Alexsys (alexandephilia). Data peta turunan OpenStreetMap, kredit ke kontributor OpenStreetMap.
- Simulasi kota Jakarta open-world di browser, diorama arsitektur yang hidup, bukan game menang kalah. Berpusat di Jakarta Pusat dan meluas, misalnya Senayan/GBK, SCBD, Slipi, Tomang, Tanah Abang.
- Isi simulasinya: kota 3D isometrik atau perspektif, siklus siang malam, cuaca badai tropis lokal dengan petir dan pantulan permukaan basah, lalu lintas kiri ala Indonesia (mobil, taksi Bluebird/Green SM/Silverbird, TransJakarta BRT, bajaj, mikrolet, ojek online, truk), pejalan kaki dengan jadwal (jam sibuk, salat Jumat di Istiqlal, Car Free Day Minggu, Ramadan/Lebaran, pemadaman listrik), transit KRL, KAI, MRT bawah tanah, hewan, audio spasial, dan sistem bencana (ledakan nuklir, meteor, tripod alien, gempa) dengan kerusakan persisten.
- Skala menurut README: 108.369 bangunan OSM, 23.173 segmen jalan, 2.833 bangunan bespoke/handcrafted, 718 modul engine ES. Catatan: blurb About repo yang lebih lama masih menyebut 23.322 bangunan dan 10.480 segmen jalan, README tampaknya angka yang lebih baru.
- Aktivitas repo per 25 Desember 2026: publik, branch utama main, 4 branch, 1 tag, 155 commit, commit terakhir sekitar 5 hari sebelumnya, 124 star, 30 fork, 1 issue terbuka, 2 pull request terbuka, 3 kontributor: alexandephilia (Alexsys), claude, devin-ai-integration[bot]. Terlihat dibangun dengan agent AI.

## Postingan Threads-nya

- Pembuat: @0xnihilist, topik AI Threads, tanggal 06/12/2026, sekitar 12 ribu views.
- URL kanonis: https://www.threads.com/@0xnihilist/post/DgmtQ7vkaci
- Isi: setelah empat hari membangun diorama Jakarta, pembuatnya kangen SimCity yang lebih modern, lalu membuat JakSim, Jakarta isometrik open-source di browser dengan Three.js dan GLSL custom, siklus siang malam, kemacetan, TransJakarta, kereta lokal, hujan, jam kerja, Car Free Day, 23.000+ bangunan dari data OSM, campuran aset prosedural dan model arsitektur custom (Monas, Plaza Indonesia, Central Park, dan lain-lain).
- Postingan lanjutan: kendaraan, pohon, fasad, landmark semua dibentuk murni lewat kode, dibangun bersama swarm agent Gemini (Gemini Neon 4 XHigh, Ultra Plan), siapa pun boleh menambah aset karena rules-nya ada di Agents.md, undangan kontribusi bangunan, warung, ruko, bahkan kampung sendiri, dengan link langsung ke repo GitHub.
- Hubungan: postingan itu pengumuman peluncuran repo yang sama. Pembuatnya tampil sebagai pencipta proyek, pemilik repo alexandephilia/Alexsys, postingan tidak menyatakan sendiri bahwa handle Threads dan akun GitHub orang yang sama, jadi kaitan identitas itu tersirat, belum terbukti.

## Yang diambil untuk PurwokertoSim

- Struktur proyek dan tools-nya, lihat [[04-tools-dan-teknologi]].
- Rules kerja agent-nya, lihat [[05-rules-agents-md]].
- Cara bangunan dibentuk dari kode, lihat [[03-gambar-dan-kode-bangunan]].
- Gaya visual diorama miniatur, lihat [[02-gaya-diorama-miniatur]].

Yang tidak bisa disalin mentah: data zonasi RDTR DKI, logo brand Jakarta, sistem transit Jakarta. Penggantinya Trans Banyumas, angkot, kereta stasiun.
