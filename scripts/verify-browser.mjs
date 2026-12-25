#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

/**
 * Headless Chrome WebGL2 verification of the six-region diorama and Tier A sites.
 * Optional positional arguments after the output directory and prefix select presets.
 */

const OUT_DIR =
  process.argv[2] ||
  'C:\\Users\\marsa_kumara\\.gemini\\antigravity-cli\\brain\\1db35e28-4838-4080-8518-e0a8b2c3e7f9';
const PREFIX = process.argv[3] || 'purwokertosim-t1';
const SELECTED = new Set(process.argv.slice(4));
const URL = 'http://127.0.0.1:8098/';
const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];

fs.mkdirSync(OUT_DIR, { recursive: true });

function findBrowser() {
  for (const p of CHROME_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('No local Chrome/Edge executable found.');
}

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  throw new Error(`Vite server did not respond at ${url} within ${timeoutMs}ms`);
}

async function main() {
  const executablePath = findBrowser();
  console.log('[verify] Starting Vite dev server on 127.0.0.1:8098...');
  const viteProc = spawn(
    process.execPath,
    [path.join(process.cwd(), 'node_modules', 'vite', 'bin', 'vite.js'), '--host', '127.0.0.1', '--port', '8098', '--strictPort'],
    { stdio: 'pipe' }
  );

  let browser;
  const pageErrors = [];
  const consoleErrors = [];

  try {
    await waitForServer(URL);
    console.log(`[verify] Launching Chrome: ${executablePath}`);
    browser = await chromium.launch({
      executablePath,
      headless: true,
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
        '--no-sandbox',
      ],
    });

    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(() => window.__PURWOKERTOSIM_READY === true, null, { timeout: 120000 });
    await page.waitForTimeout(1200);

    const status = await page.evaluate(() => {
      const c = document.getElementById('scene-canvas');
      const api = window.__PURWOKERTOSIM_API;
      const stats = api?.getStats?.() || null;
      const districts = performance.getEntriesByType('resource')
        .filter((entry) => /\/data\/districts\/[^/]+\.json$/.test(entry.name));
      return {
        mode: api?.getMode?.(),
        stats,
        loadedDistricts: stats?.loadedDistricts ?? api?.getLoadedDistricts?.() ?? [],
        hasWebGL2: !!c?.getContext('webgl2'),
        progressiveDistrictLoads: districts.length === 6
          && districts.every((entry, i) => i === 0 || entry.startTime >= districts[i - 1].responseEnd),
        jsHeapMiB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
      };
    });
    console.log('[verify] Runtime status:', JSON.stringify(status, null, 2));
    if (!status.hasWebGL2) throw new Error('WebGL2 unavailable');
    if (status.mode !== 'ilustrasi') throw new Error(`Expected mode ilustrasi, got ${status.mode}`);
    const loadedCount = Array.isArray(status.loadedDistricts)
      ? status.loadedDistricts.length
      : Number(status.loadedDistricts || 0);
    if (loadedCount !== 6) throw new Error(`Expected 6 districts loaded, got ${loadedCount}`);
    const totalBuildings = Number(status.stats?.totalBuildings || 0);
    const world = JSON.parse(fs.readFileSync('public/data/world-index.json', 'utf8'));
    const expected = world.districts.reduce((sum, district) => sum + district.counts.buildings, 0);
    if (totalBuildings !== expected || !status.progressiveDistrictLoads) {
      throw new Error(`Expected six sequential district loads and ${expected} rendered buildings, got ${totalBuildings}`);
    }

    const captures = [
      { preset: 'bridge', file: `${PREFIX}-jembatan-kranji.png`, bridge: 'w189172332' },
      { preset: 'station', file: `${PREFIX}-stasiun-purwokerto.png`, target: [-1373, -537, 180, 'obliqueSE'] },
      { preset: 'corridor', file: `${PREFIX}-koridor-jenderal-sudirman.png`, target: [-810, 85, 105, 'obliqueSE'] },
      { preset: 'overview', file: `${PREFIX}-overview-6wilayah.png` },
      { preset: 'alun', file: `${PREFIX}-alun-masjid.png` },
      { preset: 'rita', file: `${PREFIX}-rita-supermall.png` },
      { preset: 'unsoed', file: `${PREFIX}-rektorat-unsoed.png` },
      { preset: 'dukuhwaluh', file: `${PREFIX}-dukuhwaluh-ump.png` },
      { preset: 'baturraden', file: `${PREFIX}-baturraden-slamet.png` },
    ];

    let captured = 0;
    for (const cap of captures) {
      if (SELECTED.size && !SELECTED.has(cap.preset)) continue;
      await page.evaluate(async ({ preset, target, bridge }) => {
        const api = window.__PURWOKERTOSIM_API;
        api.setWeather('cerah');
        api.setTimeHour(9.25);
        if (bridge) {
          const world = await (await fetch('/data/world-index.json')).json();
          const { p } = world.spine.bridges.find((b) => b.id === bridge);
          target = [(p[0] + p.at(-2)) / 2, (p[1] + p.at(-1)) / 2, 110, 'obliqueNE'];
        }
        if (target) {
          api.setPreset('alun');
          window.__inspectTarget(...target);
        } else {
          api.setPreset(preset);
        }
      }, cap);
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      await page.waitForTimeout(900);
      const out = path.join(OUT_DIR, cap.file);
      await page.screenshot({ path: out, fullPage: false, timeout: 90000 });
      captured++;
      console.log(`[verify] Saved ${out}`);
    }

    if (pageErrors.length > 0 || consoleErrors.length > 0) {
      console.error('[verify] Page errors:', pageErrors);
      console.error('[verify] Console errors:', consoleErrors);
      throw new Error(`Browser errors: ${pageErrors.length} page, ${consoleErrors.length} console`);
    }

    if (!captured) throw new Error('No matching screenshot presets');
    console.log(`[verify] SUCCESS — 0 page errors, 0 console errors, 6/6 districts, ${totalBuildings} buildings rendered, ${captured} screenshots captured.`);
  } finally {
    if (browser) await browser.close();
    viteProc.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error('[verify] FATAL:', err);
  process.exit(1);
});
