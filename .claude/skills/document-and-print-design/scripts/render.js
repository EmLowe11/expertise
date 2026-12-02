#!/usr/bin/env node
// Render an HTML or SVG file to PDF or PNG using the preinstalled Playwright Chromium.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [src, out] = process.argv.slice(2);
  if (!src || !out) { console.error('usage: render.js <input.html|svg> <output.pdf|png>'); process.exit(1); }
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + path.resolve(src));
  if (out.endsWith('.pdf')) {
    await page.pdf({ path: out, preferCSSPageSize: true, printBackground: true });
  } else {
    await page.screenshot({ path: out, fullPage: true, omitBackground: true });
  }
  await browser.close();
  console.log('wrote ' + out);
})().catch(e => { console.error(e.message); process.exit(1); });
