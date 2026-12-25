#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

/**
 * Headless Chrome WebGL2 verification script for PurwokertoSim v0.1.
 * Launches Vite dev server on http://127.0.0.1:8098/, asserts zero errors,
 * verifies Mode Ilustrasi + all 6 districts + Gunung Slamet backdrop,
 * and saves verification screenshots to the specified artifact directory
 * (keeps D:\PurwokertoMiniatur free of temporary screenshots per AGENTS.md Rule 8).
 */

const OUT_DIR =
  process.argv[2] ||
  'C:\\Users\\marsa_kumara\\.gemini\\antigravity-cli\\brain\\1db35e28-4838-4080-8518-e0a8b2c3e7f9';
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
    await page.waitForFunction(() => window.__PURWOKERTOSIM_READY === true, null, { timeout: 60000 });
    await page.waitForTimeout(900);

    const status = await page.evaluate(() => {
      const canvas = document.getElementById('scene-canvas');
      const gl = canvas ? canvas.getContext('webgl2') : null;
      return {
        mode: window.__PURWOKERTOSIM_API?.getMode(),
        loaded: window.__PURWOKERTOSIM_API?.getLoadedDistricts(),
        world: window.__PURWOKERTOSIM_API?.getWorldInfo(),
        hasWebGL2: !!gl,
        canvasW: canvas?.width || 0,
        canvasH: canvas?.height || 0,
      };
    });

    console.log('[verify] Runtime status:', JSON.stringify(status, null, 2));
    if (!status.hasWebGL2) throw new Error('WebGL2 context unavailable.');
    if (status.mode !== 'ilustrasi') throw new Error(`Expected default mode ilustrasi, got ${status.mode}`);
    if (status.loaded.length !== 6) throw new Error(`Expected 6 loaded districts, got ${status.loaded.length}`);

    // 1. Default Hero Overview: 6 regions + Gunung Slamet north backdrop
    const shotOverview = path.join(OUT_DIR, 'purwokertosim-v01-ilustrasi-overview.png');
    await page.screenshot({ path: shotOverview, fullPage: false });
    console.log(`[verify] Saved ${shotOverview}`);

    // 2. Baturraden & Gunung Slamet oblique view
    await page.evaluate(() => window.__PURWOKERTOSIM_API.setPreset('baturraden'));
    await page.waitForTimeout(700);
    const shotBaturraden = path.join(OUT_DIR, 'purwokertosim-v01-ilustrasi-baturraden-slamet.png');
    await page.screenshot({ path: shotBaturraden, fullPage: false });
    console.log(`[verify] Saved ${shotBaturraden}`);

    // 3. Pusat Purwokerto urban diorama close-up
    await page.evaluate(() => window.__PURWOKERTOSIM_API.setPreset('pusat'));
    await page.waitForTimeout(700);
    const shotPusat = path.join(OUT_DIR, 'purwokertosim-v01-ilustrasi-pusat.png');
    await page.screenshot({ path: shotPusat, fullPage: false });
    console.log(`[verify] Saved ${shotPusat}`);

    // Check pixel variance via canvas sample (not blank)
    const pixelStats = await page.evaluate(() => {
      const c = document.getElementById('scene-canvas');
      const tmp = document.createElement('canvas');
      tmp.width = 64;
      tmp.height = 40;
      const ctx = tmp.getContext('2d');
      ctx.drawImage(c, 0, 0, 64, 40);
      const data = ctx.getImageData(0, 0, 64, 40).data;
      const uniq = new Set();
      for (let i = 0; i < data.length; i += 16) {
        uniq.add(`${data[i] >> 4},${data[i + 1] >> 4},${data[i + 2] >> 4}`);
      }
      return { uniqueColorBuckets: uniq.size };
    });
    console.log('[verify] Canvas pixel stats:', pixelStats);
    if (pixelStats.uniqueColorBuckets < 8) {
      throw new Error(`Canvas appears blank or flat (${pixelStats.uniqueColorBuckets} color buckets).`);
    }

    if (pageErrors.length > 0 || consoleErrors.length > 0) {
      console.error('[verify] Page errors:', pageErrors);
      console.error('[verify] Console errors:', consoleErrors);
      throw new Error(`Browser reported ${pageErrors.length} pageerrors and ${consoleErrors.length} console errors.`);
    }

    console.log('[verify] SUCCESS — 0 page errors, 0 console errors, WebGL2 active, Mode Ilustrasi verified.');
  } finally {
    if (browser) await browser.close();
    viteProc.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error('[verify] FATAL:', err);
  process.exit(1);
});
