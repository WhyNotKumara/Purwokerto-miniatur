---
tags:
  - proyek
  - purwokertosim
  - tools
---

# Tools dan Teknologi

Tools [[01-jaksim-referensi|JakSim]], yang sama akan dipakai [[00-purwokertosim]].

## Stack

- Bahasa: JavaScript 98,7 persen repo, modul ES modular, shader GLSL custom (31 program shader patch bersama).
- Rendering: Three.js r180 (three ^0.180.0) di WebGL2, backend WebGPU eksperimental di balik flag URL, PBR, tonemapping AgX, bayangan PCSS, GTAO, bloom, MSAA 4x + FXAA-lite, dua mode visual Realism dan Ilustrasi cel. Gayanya di [[02-gaya-diorama-miniatur]].
- Fisika dan kehancuran: Rapier3D WASM (@dimforge/rapier3d-compat 0.21.0, lazy-loaded), fraktur prosedural, MPM granular, fluida dan volumetrik GPU 3D.
- Simulasi: satu state dunia otoritatif, ledger warga dan kendaraan, kernel agent GOAP terbatas, okupansi bangunan GPU dan skinning skeletal GPU, 7 Web Worker, caching L1 sampai L4 (service worker + OPFS/IndexedDB).
- Peta dan data: geometri OpenStreetMap digabung Overture Maps, elevasi Copernicus DEM, prior zonasi RDTR DKI Jakarta, martinez-polygon-clipping dan polyclip-ts untuk geometri, 205 logo brand dan sipil terkurasi di public/logos. Cara bangunan dibentuk di [[03-gambar-dan-kode-bangunan]].
- Build dan QA: Vite 6 (vite ^6.0.0), Motion 12 (motion ^12.0.0), validasi JSON Schema Ajv, Node native test runner (README menyebut 465 file tes), Playwright E2E. Deploy Vercel (vercel.json).

## Cara menjalankan

Menurut README, belum dieksekusi: butuh Node.js 18+. npm install, lalu npm run dev, buka http://127.0.0.1:8098/ di browser WebGL2. Produksi dan verifikasi: npm run build, npm run preview, npm run check (tes + audit performa dan geo + build), npm run e2e:architecture.

## Struktur file utama

Root: index.html, package.json, package-lock.json, vite.config.js, vercel.json, README.md, AGENTS.md, CLAUDE.md, HANDOFF.md, LICENSE.

Folder:

- src/: kode engine, sekitar 60 modul termasuk arch/, audio/, disaster/, engine/, post/, sim/, ui/, world/, plus main.js dan config.js.
- sites/: data JSON per situs plus skema.
- data/rdtr/: data zonasi.
- docs/: dokumen arsitektur dan catatan riset.
- scripts/: tooling build dan data, misalnya who-owns.mjs, inspect-zone.mjs.
- public/: service worker, logo, aset.
- tests/: tes.
- .github/workflows/: CI.

Rules kerja agent di dalam struktur itu: [[05-rules-agents-md]].
