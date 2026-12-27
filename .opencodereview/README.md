# Open Code Review (Alibaba) — Delegation Mode

Konfigurasi `.opencodereview/rule.json` memakai skema resmi `alibaba/open-code-review` (`rules[{path, rule, merge_system_rule}]` dan `exclude[]`) **tanpa** menambah LLM provider maupun API key baru.

## Prioritas resolusi aturan
1. Flag CLI `--rule <path>`
2. `<repo>/.opencodereview/rule.json` *(file ini)*
3. `~/.opencodereview/rule.json`
4. Aturan bawaan `system_rules.json` (digabung karena `merge_system_rule: true`)

## Mode delegasi (tanpa provider baru)
Host coding agent menjalankan review menggunakan kuota sendiri; `ocr` hanya menyiapkan diff git & aturan yang cocok secara deterministik:

```bash
# 1. Preview daftar file diff yang akan direview
ocr delegate preview --format json

# 2. Preview rentang commit atau commit tertentu
ocr delegate preview --format json --from main~1 --to HEAD
ocr delegate preview --format json --commit <hash>

# 3. Lihat aturan yang cocok untuk file tertentu
ocr delegate rule --format json src/world/landmarks/civic-corridor-landmarks.js

# 4. Validasi kecocokan glob aturan
ocr rules check src/world/landmarks/alun-alun-landmarks.js
```

Catatan: file biner, data mentah (`data/raw/**`), hasil kompilasi (`public/data/**`), gambar referensi (`bahan/**`, `_reference/**`, `docs/screenshots/**`), dan artefak build (`dist/**`) dikecualikan melalui `exclude`.
