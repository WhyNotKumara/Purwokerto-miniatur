# PurwokertoSim v0.1

Simulasi kota diorama miniatur 3D enam wilayah di Banyumas:

- **Purwokerto Utara** (Kecamatan)
- **Purwokerto Barat** (Kecamatan)
- **Purwokerto Selatan** (Kecamatan)
- **Purwokerto Timur** (Kecamatan)
- **Dukuhwaluh** (Desa di Kecamatan Kembaran)
- **Baturraden** (Kecamatan di kaki Gunung Slamet)

Ditambah **Gunung Slamet** sebagai latar utara wajib dari data elevasi Copernicus DEM.

## Struktur Proyek

Mengikuti pola referensi [JakSim](https://github.com/alexandephilia/JakSim) (lisensi MIT), tanpa menyalin zonasi RDTR DKI Jakarta, logo Jakarta, TransJakarta, KRL, atau MRT.

- `AGENTS.md` — Aturan kerja proyek (wajib dibaca agent/kontributor)
- `HANDOFF.md` / `docs/08-handoff.md` — Status progres proyek
- `docs/` — Salinan catatan proyek `00` sampai `09` dan riset di `docs/research/`
- `data/raw/` — Data mentah OpenStreetMap, Overture Maps, HDX/BPS, & Copernicus DEM (**TIDAK BOLEH DIUBAH**; diverifikasi SHA-256 via `data/raw/manifest.json`)
- `public/data/` — Hasil olahan engine-ready (proyeksi metrik, terrain DEM, indeks wilayah, payload per distrik)
- `src/` — Engine diorama Three.js WebGL2 (default **Mode Ilustrasi** cel-shaded ringan untuk grafis terintegrasi, dengan opsi **Mode Realism**)
- `scripts/` — Script unduh OSM/DEM, kompilasi dunia, inspeksi (`who-owns.mjs`, `inspect-zone.mjs`), audit, dan verifikasi browser
- `tests/` — Test suite Node native test runner

## Perintah Utama

```bash
npm install
npm run fetch:osm        # Unduh data OSM mentah 6 wilayah + puncak Slamet
npm run fetch:dem        # Unduh grid elevasi Copernicus DEM mentah
npm run fetch:overture   # Unduh tapak gedung Overture Maps (GeoParquet HTTP range)
npm run compile:world    # Olah data mentah menjadi aset engine di public/data/
npm run dev              # Jalankan dev server di http://127.0.0.1:8098/
npm run build            # Build produksi ke dist/
npm run preview          # Pratinjau build produksi di http://127.0.0.1:8098/
npm run check            # Test + audit invarian + audit geometri + build
npm run verify:browser   # Verifikasi WebGL2 & screenshot di Chrome
```

## Lisensi & Atribusi

- Kode: MIT License (lihat [`LICENSE`](LICENSE))
- Referensi struktur: JakSim (MIT License, Copyright 2026 Alexsys / `alexandephilia`)
- Data peta: © OpenStreetMap contributors (ODbL)
- Data bangunan pelengkap: Overture Maps Foundation (Buildings theme: ODbL; GERS IDs/metadata: CDLA-Permissive-2.0; sumber: OSM, Microsoft, Google Open Buildings)
- Batas administrasi: BPS / Kemendagri via HDX cod-ab-idn (CC BY-IGO)
- Data elevasi: Copernicus DEM GLO-30 (EU Copernicus AWS Open Data)
