#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * PurwokertoSim invariant audit (AGENTS.md Rules 3, 5, 7).
 * Enforces:
 *   1. ZERO Math.random in src/ and scripts/ (deterministic seeded PRNG only)
 *   2. ZERO literal shader patch keys (onBeforeCompile / customProgramCacheKey) in src/
 *   3. ZERO Jakarta contamination (RDTR DKI, TransJakarta, Monas, KRL, MRT Jakarta) in src/
 *   4. Default visual mode in src/config.js is 'ilustrasi'
 *   5. Untouched raw files in data/raw/ match SHA-256 checksums in data/raw/manifest.json
 */

const ROOT = process.cwd();
const errors = [];

function walkCode(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkCode(p, out);
    else if (/\.(js|mjs|ts|glsl)$/.test(e.name)) out.push(p);
  }
  return out;
}

const selfPath = path.resolve(ROOT, 'scripts', 'audit-invariants.mjs');
const srcFiles = walkCode(path.join(ROOT, 'src'));
const scriptFiles = walkCode(path.join(ROOT, 'scripts')).filter((p) => path.resolve(p) !== selfPath);

// 1. Zero Math.random
for (const file of [...srcFiles, ...scriptFiles]) {
  const txt = fs.readFileSync(file, 'utf8');
  if (/\bMath\.random\s*\(/.test(txt)) {
    errors.push(`Forbidden Math.random() in ${path.relative(ROOT, file)}`);
  }
}

// 2. Zero shader patch keys in src/
for (const file of srcFiles) {
  const txt = fs.readFileSync(file, 'utf8');
  if (/\bonBeforeCompile\b|\bcustomProgramCacheKey\b/.test(txt)) {
    errors.push(`Forbidden shader patch key in ${path.relative(ROOT, file)}`);
  }
}

// 3. Zero Jakarta-specific contamination in src/
const forbiddenTerms = [/transjakarta/i, /rdtr\s*dki/i, /\bmonas\b/i, /\bmrt\s*jakarta\b/i, /\bkrl\s*jabodetabek\b/i, /sudirman-thamrin/i];
for (const file of srcFiles) {
  const txt = fs.readFileSync(file, 'utf8');
  for (const rx of forbiddenTerms) {
    if (rx.test(txt)) {
      errors.push(`Jakarta term (${rx}) found in ${path.relative(ROOT, file)}`);
    }
  }
}

// 4. Default mode must be 'ilustrasi'
const cfgPath = path.join(ROOT, 'src', 'config.js');
if (!fs.existsSync(cfgPath)) {
  errors.push('Missing src/config.js');
} else {
  const cfg = fs.readFileSync(cfgPath, 'utf8');
  if (!/DEFAULT_VISUAL_MODE\s*=\s*['"]ilustrasi['"]/.test(cfg)) {
    errors.push("DEFAULT_VISUAL_MODE in src/config.js must be 'ilustrasi'");
  }
}

// 5. Raw data immutability check via SHA-256 manifest
const manifestPath = path.join(ROOT, 'data', 'raw', 'manifest.json');
let verifiedRaw = 0;
if (!fs.existsSync(manifestPath)) {
  errors.push('Missing data/raw/manifest.json');
} else {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  for (const [rel, meta] of Object.entries(manifest.files || {})) {
    const full = path.join(ROOT, rel);
    if (!fs.existsSync(full)) {
      errors.push(`Missing raw file listed in manifest: ${rel}`);
      continue;
    }
    const buf = fs.readFileSync(full);
    const digest = crypto.createHash('sha256').update(buf).digest('hex');
    if (digest !== meta.sha256) {
      errors.push(`Raw file SHA-256 mismatch (MODIFIED!): ${rel}`);
    } else {
      verifiedRaw++;
    }
  }
}

if (errors.length > 0) {
  console.error('[audit:perf] FAILED:');
  for (const err of errors) console.error('  -', err);
  process.exit(1);
}

console.log(`[audit:perf] OK — ${srcFiles.length} src files, ${scriptFiles.length} scripts, ${verifiedRaw} immutable raw files verified (0 Math.random, 0 shader patches, 0 Jakarta leaks, default='ilustrasi').`);
