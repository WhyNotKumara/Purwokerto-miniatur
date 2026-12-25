# CLAUDE.md — PurwokertoSim

Baca [`AGENTS.md`](AGENTS.md) sebagai aturan kerja utama dan [`docs/08-handoff.md`](docs/08-handoff.md) sebagai status proyek terakhir sebelum melakukan perubahan apa pun.

Ringkasan cepat:
- Jangan pernah mengubah file apa pun di `data/raw/`.
- Nol `Math.random` di `src/` atau `scripts/`; wajib deterministik ber-seed.
- Nol kunci shader patch literal baru.
- Default mode visual: `ilustrasi` (cel-shaded ringan untuk laptop 8 GB RAM / grafis terintegrasi).
- Cek kepemilikan modul: `node scripts/who-owns.mjs <query>` dan `node scripts/inspect-zone.mjs <slug>`.
- Sebelum klaim selesai: jalankan `npm run check` dan perbarui `docs/08-handoff.md` (serta salin ke `HANDOFF.md` dan vault Obsidian `PwtMiniatur\08-handoff.md`).
