#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { ACTIVE_DISTRICT_SLUGS, isDistrictActive } from '../src/config.js';

/**
 * Headless Chrome WebGL2 verification of the active v0.1 diorama (5 regions)
 * and Tier A sites. Optional positional arguments after the output directory and prefix select presets.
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
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
        '--no-sandbox',
      ],
    });

    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const capture = await page.context().newCDPSession(page);
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window);
      let draw;
      window.requestAnimationFrame = (callback) => {
        if (callback.name !== 'animate') return raf(callback);
        draw = callback;
        return 0;
      };
      window.__drawVerificationFrame = () => draw?.(performance.now());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(() => window.__PURWOKERTOSIM_READY === true, null, { timeout: 120000 });
    await page.waitForTimeout(1200);

    const expectedCount = ACTIVE_DISTRICT_SLUGS.length;
    const status = await page.evaluate((count) => {
      const c = document.getElementById('scene-canvas');
      const api = window.__PURWOKERTOSIM_API;
      const stats = api?.getStats?.() || null;
      const districts = performance.getEntriesByType('resource')
        .filter((entry) => /\/data\/districts\/[^/]+\.json$/.test(entry.name));
      return {
        mode: api?.getMode?.(),
        stats,
        loadedDistricts: stats?.loadedDistricts ?? api?.getLoadedDistricts?.() ?? [],
        fetchedDistrictUrls: districts.map((entry) => entry.name),
        hasWebGL2: !!c?.getContext('webgl2'),
        progressiveDistrictLoads: districts.length === count
          && districts.every((entry, i) => i === 0 || entry.startTime >= districts[i - 1].responseEnd),
        jsHeapMiB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
      };
    }, expectedCount);
    console.log('[verify] Runtime status:', JSON.stringify(status, null, 2));
    if (await page.locator('[data-preset="alun-slamet"]').count()) throw new Error("Unexpected mountain preset");
    if (!status.hasWebGL2) throw new Error('WebGL2 unavailable');
    if (status.mode !== 'ilustrasi') throw new Error(`Expected mode ilustrasi, got ${status.mode}`);
    const loadedCount = Array.isArray(status.loadedDistricts)
      ? status.loadedDistricts.length
      : Number(status.loadedDistricts || 0);
    if (loadedCount !== expectedCount) {
      throw new Error(`Expected ${expectedCount} active districts loaded, got ${loadedCount}`);
    }
    if (!isDistrictActive('baturraden')) {
      const loadedBtr = status.loadedDistricts.includes('baturraden')
        || status.fetchedDistrictUrls.some((u) => /baturraden\.json/.test(u));
      if (loadedBtr) throw new Error('Disabled district baturraden must not be loaded or fetched');
    }
    const totalBuildings = Number(status.stats?.totalBuildings || 0);
    const world = JSON.parse(fs.readFileSync('public/data/world-index.json', 'utf8'));
    const expected = world.districts
      .filter((district) => isDistrictActive(district.slug))
      .reduce((sum, district) => sum + district.counts.buildings, 0);
    if (totalBuildings !== expected || !status.progressiveDistrictLoads) {
      throw new Error(`Expected ${expectedCount} sequential district loads and ${expected} rendered buildings, got ${totalBuildings}`);
    }

    const targets = [...SELECTED].filter((value) => /^point:[\w-]+:-?\d+(?:\.\d+)?:-?\d+(?:\.\d+)?(?::(?:plan|oblique(?:NE|NW|SE|SW)|grazing[NEWS])(?::\d+)?)?$/.test(value));
    const captures = [
      { preset: 'uin', file: PREFIX + '-uin.png' },
      { preset: 'abiyasa', file: PREFIX + '-abiyasa.png' },
      { preset: 'malam', file: PREFIX + '-malam.png', target: [-477, 102, 72, 'obliqueNE'], hour: 20 },
      { preset: 'gor', file: PREFIX + '-gor.png' },
      { preset: 'overview', file: `${PREFIX}-overview-5wilayah.png` },
      { preset: 'bridge', file: `${PREFIX}-jembatan-kranji.png`, bridge: 'w189172332' },
      { preset: 'station', file: `${PREFIX}-stasiun-purwokerto.png`, target: [-1373, -537, 180, 'obliqueSE'] },
      { preset: 'tugu', file: `${PREFIX}-tugu-banjaran.png` },
      { preset: 'underpass', file: `${PREFIX}-underpass.png` },
      { preset: 'corridor', file: `${PREFIX}-koridor-jenderal-sudirman.png`, target: [-810, 85, 105, 'obliqueSE'] },
      { preset: 'alun', file: `${PREFIX}-alun-masjid.png` },
      { preset: 'rita', file: `${PREFIX}-rita-supermall.png` },
      { preset: 'teratai', file: `${PREFIX}-menara-teratai.png` },
      { preset: 'unsoed', file: `${PREFIX}-rektorat-unsoed.png` },
      { preset: 'dukuhwaluh', file: `${PREFIX}-dukuhwaluh-ump.png` },
      { preset: 'ump-simpang', file: `${PREFIX}-simpang.png`, target: [3910, -1194.5, 30, 'obliqueSW', 2.3] },
      { preset: 'ump-jalan', file: `${PREFIX}-jalan.png`, target: [4125, -1361, 42, 'obliqueNW', 1.85] },
      { preset: 'ump-utara', file: `${PREFIX}-utara.png`, target: [4121, -1328, 45, 'obliqueN', 1.2] },
      { preset: 'ump-dalam', file: `${PREFIX}-dalam.png`, target: [4131, -1349, 45, 'obliqueS', 1.55] },
      { preset: 'ump-pusat', file: `${PREFIX}-pusat.png`, target: [4119, -1295, 35, 'grazingN', 1.9] },
      { preset: 'ump-gerbang', file: `${PREFIX}-gerbang-ump.png`, target: [4128, -1358, 38, 'obliqueNW'] },
      { preset: 'ump-kantor', file: `${PREFIX}-kantor-pusat.png`, target: [4124, -1304, 43, 'obliqueNE'] },
      { preset: 'ump-serbaguna', file: `${PREFIX}-serbaguna-kolam.png`, target: [4197, -1273, 46, 'obliqueSW'] },
      { preset: 'ump-baedhowi', file: `${PREFIX}-gedung-baedhowi.png`, target: [4234, -1161, 38, 'grazingE'] },
      { preset: 'ump-masjid', file: `${PREFIX}-masjid-ahmad-dahlan.png`, target: [4231, -1253, 41, 'obliqueSE'] },
      { preset: 'ump-tower', file: `${PREFIX}-ump-tower.png`, target: [4232, -1116, 61, 'obliqueSE'] },
      { preset: 'ump-auditorium', file: `${PREFIX}-auditorium-lapangan.png`, target: [4404, -1148, 63, 'obliqueSW'], hour: 15.25 },
      { preset: 'ump-fts', file: `${PREFIX}-fakultas-teknik-sains.png`, target: [4137, -1134, 43, 'obliqueSE'] },
      { preset: 'ump-atap', file: `${PREFIX}-atap-we-are-ump.png`, target: [4223, -1284, 40, 'obliqueSW'], hour: 15.0 },
      { preset: 'ump-kantor-kolam', file: `${PREFIX}-kantor-serbaguna-kolam.png`, target: [4170, -1304, 107, 'obliqueNE'] },
      { preset: 'ump-masjid-tower', file: `${PREFIX}-masjid-dan-tower.png`, target: [4239, -1185, 115, 'obliqueSE'] },
      { preset: 'ump-dekat', file: `${PREFIX}-dukuhwaluh-dekat.png`, target: [4246, -1220, 216, 'obliqueSE'] },
      { preset: 'ump-denah', file: `${PREFIX}-denah-kampus.png`, target: [4272, -1220, 205, 'plan'] },
      { preset: 'ump-jauh', file: `${PREFIX}-dukuhwaluh-jauh.png`, target: [3850, -1460, 795, 'obliqueSE'] },
      ...targets.map((preset) => {
        const [, name, x, z, view = 'obliqueSE', radius = 105] = preset.split(':');
        return { preset, file: `${PREFIX}-${name}.png`, target: [+x, +z, +radius, view] };
      }),
    ];
    const missing = [...SELECTED].filter((preset) => !captures.some((cap) => cap.preset === preset));
    if (missing.length) throw new Error(`Unknown screenshot preset(s): ${missing.join(', ')}`);

    let captured = 0;
    for (const cap of captures) {
      if (SELECTED.size && !SELECTED.has(cap.preset)) continue;
      if (!SELECTED.size && cap.preset.startsWith('ump-')) continue;
      const contextPreset = cap.preset.startsWith('ump-') ? 'dukuhwaluh' : 'alun';
      console.log(`[verify] Framing ${cap.preset}`);
      await page.evaluate(async ({ preset, target, bridge, contextPreset, hour = 9.25 }) => {
        const api = window.__PURWOKERTOSIM_API;
        api.setWeather('cerah');
        api.setTimeHour(hour);
        if (bridge) {
          const world = await (await fetch('/data/world-index.json')).json();
          const { p } = world.spine.bridges.find((b) => b.id === bridge);
          target = [(p[0] + p.at(-2)) / 2, (p[1] + p.at(-1)) / 2, 110, 'obliqueNE'];
        }
        if (target) {
          api.setPreset(contextPreset);
          window.__inspectTarget(...target);
        } else {
          api.setPreset(preset);
        }
        window.__drawVerificationFrame();
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }, { ...cap, contextPreset });
      const out = path.join(OUT_DIR, cap.file);
      const { data } = await capture.send('Page.captureScreenshot', {
        format: 'png', captureBeyondViewport: false, optimizeForSpeed: true,
      });
      fs.writeFileSync(out, Buffer.from(data, 'base64'));
      captured++;
      console.log(`[verify] Saved ${out}`);
    }

    if (pageErrors.length > 0 || consoleErrors.length > 0) {
      console.error('[verify] Page errors:', pageErrors);
      console.error('[verify] Console errors:', consoleErrors);
      throw new Error(`Browser errors: ${pageErrors.length} page, ${consoleErrors.length} console`);
    }

    if (!captured) throw new Error('No matching screenshot presets');
    console.log(`[verify] SUCCESS — 0 page errors, 0 console errors, ${expectedCount}/${expectedCount} active districts, ${totalBuildings} buildings rendered, ${captured} screenshots captured.`);
  } finally {
    if (browser) await browser.close();
    viteProc.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error('[verify] FATAL:', err);
  process.exit(1);
});
